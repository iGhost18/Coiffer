const { authenticate } = require("../middleware/auth");
const router = require("express").Router();
const mongoose = require("mongoose");
const Story = require("../models/story");
const User = require("../models/user");
const Staff = require("../models/staff");
const sendPushToOwner = require("../utils/sendPush");

const MAX_CAPTION_LENGTH = 300;

// Create a story — any authenticated User or Staff account.
router.post("/", authenticate, async (req, res) => {
  try {
    const { url, type, caption } = req.body;

    if (!url || typeof url !== "string" || url.trim() === "") {
      return res.status(400).json({ message: "Media url is required." });
    }
    if (!["image", "video"].includes(type)) {
      return res.status(400).json({ message: "Media type must be image or video." });
    }
    if (caption !== undefined && (typeof caption !== "string" || caption.length > MAX_CAPTION_LENGTH)) {
      return res.status(400).json({ message: `Caption must be a string under ${MAX_CAPTION_LENGTH} characters.` });
    }

    const newStory = new Story({
      authorId: req.auth.id,
      authorModel: req.auth.type,
      media: { url: url.trim(), type },
      caption: caption ? caption.trim() : "",
    });

    const savedStory = await newStory.save();
    (async () => {
      const isStaff = req.auth.type === "Staff";
      const Author = isStaff ? Staff : User;
      const author = await Author.findById(req.auth.id).select("username followers");
      if (!author) return;

      // Staff keep a followers list. For users, find who follows them.
      const filter = isStaff
        ? { _id: { $in: author.followers || [] } }
        : { followings: { $in: [req.auth.id, new mongoose.Types.ObjectId(req.auth.id)] } };

      const [users, staff] = await Promise.all([
        User.find(filter).select("_id"),
        Staff.find(filter).select("_id"),
      ]);

      const payload = {
        title: "New story",
        body: `${author.username} added to their story.`,
        url: "/feed",
      };

      await Promise.all([
        ...users.map((u) => sendPushToOwner(u._id, "User", payload)),
        ...staff.map((s) => sendPushToOwner(s._id, "Staff", payload)),
      ]);
    })().catch((err) => console.error("Story push failed:", err));

    res.status(201).json(savedStory);
  } catch (err) {
    console.error("POST /story failed:", err);
    res.status(500).json({ message: "Failed to create story." });
  }
});

// Active-stories feed, grouped by author, current user's own group first.
router.get("/feed", authenticate, async (req, res) => {
  try {
    const stories = await Story.find({ expiresAt: { $gt: new Date() } })
      .sort({ createdAt: 1 }) // oldest first WITHIN each author's group
      .populate({
        path: "authorId",
        select: "username profilePicture",
      });

    const groupsByAuthor = new Map();

    for (const story of stories) {
      if (!story.authorId) continue; // author account deleted mid-story-life
      const key = story.authorId._id.toString();

      if (!groupsByAuthor.has(key)) {
        groupsByAuthor.set(key, {
          authorId: story.authorId._id,
          authorModel: story.authorModel,
          username: story.authorId.username,
          profilePicture: story.authorId.profilePicture,
          stories: [],
        });
      }

      groupsByAuthor.get(key).stories.push({
        _id: story._id,
        media: story.media,
        caption: story.caption,
        createdAt: story.createdAt,
        viewed: story.viewers.map(String).includes(req.auth.id),
        // the author's own view doesn't count
        viewerCount: story.viewers.filter((id) => String(id) !== key).length,
      });
    }

    const groups = Array.from(groupsByAuthor.values());

    // Own group first, then most-recently-updated author group next.
    groups.sort((a, b) => {
      const aIsSelf = String(a.authorId) === req.auth.id;
      const bIsSelf = String(b.authorId) === req.auth.id;
      if (aIsSelf && !bIsSelf) return -1;
      if (bIsSelf && !aIsSelf) return 1;

      const aLatest = a.stories[a.stories.length - 1].createdAt;
      const bLatest = b.stories[b.stories.length - 1].createdAt;
      return new Date(bLatest) - new Date(aLatest);
    });

    res.status(200).json(groups);
  } catch (err) {
    console.error("GET /story/feed failed:", err);
    res.status(500).json({ message: "Failed to fetch story feed." });
  }
});

// Mark a single story as viewed by the current user.
router.put("/:id/view", authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid story id." });
    }

    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ message: "Story not found or expired." });

    await story.updateOne({ $addToSet: { viewers: req.auth.id } });

    // Save the time of the first view only
    if (String(story.authorId) !== req.auth.id) {
      await Story.updateOne(
        { _id: story._id, "viewLog.viewerId": { $ne: req.auth.id } },
        { $push: { viewLog: { viewerId: req.auth.id } } }
      );
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error("PUT /story/:id/view failed:", err);
    res.status(500).json({ message: "Failed to mark story as viewed." });
  }
});

// Who viewed your story, newest first. Only the author can see this.
router.get("/:id/viewers", authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid story id." });
    }

    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ message: "Story not found or expired." });

    if (String(story.authorId) !== req.auth.id) {
      return res.status(403).json({ message: "You can only see your own story viewers." });
    }

    const ids = story.viewers.filter((id) => id !== req.auth.id);
    const [users, staff] = await Promise.all([
      User.find({ _id: { $in: ids } }).select("username profilePicture").lean(),
      Staff.find({ _id: { $in: ids } }).select("username profilePicture").lean(),
    ]);

    const times = new Map(story.viewLog.map((v) => [v.viewerId, v.viewedAt]));

    const viewers = [...users, ...staff]
      .map((p) => ({ ...p, viewedAt: times.get(String(p._id)) || null }))
      .sort((a, b) => (b.viewedAt || 0) - (a.viewedAt || 0));

    res.status(200).json(viewers);
  } catch (err) {
    console.error("GET /story/:id/viewers failed:", err);
    res.status(500).json({ message: "Failed to load viewers." });
  }
});

// Delete your own story early (before the 24h TTL expiry).
router.delete("/:id", authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid story id." });
    }

    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ message: "Story not found." });

    if (String(story.authorId) !== req.auth.id) {
      return res.status(403).json({ message: "You can only delete your own story." });
    }

    await story.deleteOne();
    res.status(200).json({ message: "Story deleted." });
  } catch (err) {
    console.error("DELETE /story/:id failed:", err);
    res.status(500).json({ message: "Failed to delete story." });
  }
});

module.exports = router;