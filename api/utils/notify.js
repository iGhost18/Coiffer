const Notification = require("../models/notification");
const Staff = require("../models/staff");
const sendPushToOwner = require("./sendPush");
const { sendNotification } = require("../socket/index");

// never throws, so a failed notification can't break the action itself
async function notify(data) {
  try {
    const doc = await Notification.create(data);
    await doc.populate("senderId", "username profilePicture");
    sendNotification(String(data.receiverId), doc);
    sendPushToOwner(data.receiverId, data.receiverModel, {
      title: "Coiffer", body: data.text, url: data.link || "/",
    }).catch((err) => console.error("Push failed:", err));
  } catch (err) {
    console.error("notify failed:", err);
  }
}

async function notifyAdmins(data) {
  const admins = await Staff.find({ isAdmin: true }).select("_id").lean();
  await Promise.all(admins.map((a) => notify({ ...data, receiverId: a._id, receiverModel: "Staff" })));
}

module.exports = { notify, notifyAdmins };