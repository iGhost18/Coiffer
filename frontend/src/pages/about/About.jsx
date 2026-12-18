import "./about.css";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import Topbar from "../../components/topbar/Topbar";
import Footer from "../../components/footer/Footer";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import ChatBubbleOutlineOutlinedIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";

const FEATURES = [
  {
    Icon: PlaceOutlinedIcon,
    title: "Find Experts near you",
    text: "See who is close on a live map, who is online right now, and how far away they are.",
  },
  {
    Icon: EventAvailableOutlinedIcon,
    title: "Book in minutes",
    text: "Choose your services, pick a time and send your request straight to the Expert.",
  },
  {
    Icon: LockOutlinedIcon,
    title: "Pay with confidence",
    text: "Online payments are held securely and only released to the Expert after you confirm the service.",
  },
  {
    Icon: PhotoLibraryOutlinedIcon,
    title: "See the work first",
    text: "Browse posts, stories and galleries to judge an Expert's style before you book.",
  },
  {
    Icon: ChatBubbleOutlineOutlinedIcon,
    title: "Talk directly",
    text: "Message your Expert to share ideas, confirm details and manage your booking.",
  },
  {
    Icon: GavelOutlinedIcon,
    title: "Fair when things go wrong",
    text: "Raise a dispute in the app and we review it in good faith before the payment is released.",
  },
];

const STEPS = [
  { title: "Find", text: "Search the map or browse the feed to find an Expert whose work you love." },
  { title: "Book", text: "Pick your services and a time, then send your request and pay online." },
  { title: "Confirm", text: "Enjoy the service, then confirm it so your payment is released to the Expert." },
];

const CLIENT_POINTS = [
  "Scout groomers near you on the map",
  "Book and pay online in a few taps",
  "Your payment is protected until you confirm",
  "Save the posts and styles you love",
];

const EXPERT_POINTS = [
  "Show your craft with posts, stories and a gallery",
  "Get discovered by clients near you",
  "Manage bookings and messages in one place",
  "Share your profile link and QR code",
  "Get paid once the service is confirmed",
];

export default function About() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "About · Coiffer";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="About">
      <div className="AboutTopbar">
        <Topbar />
      </div>

      {/* ---------- Hero ---------- */}
      <section className="AboutHero">
        <div className="AboutHeroInner">
          <span className="AboutKicker">About Coiffer</span>
          <h1>
            Great grooming, <span className="AboutAccent">made simple.</span>
          </h1>
          <p>
            Coiffer connects you with independent barbers, stylists and groomers, and gives them
            the tools to grow their craft.
          </p>
        </div>
      </section>

      {/* ---------- Story ---------- */}
      <section className="AboutSection AboutStory">
        <h2>Why we built it</h2>
        <p>
          A great look is more than a haircut. It is confidence, creativity and a way of saying who
          you are. But finding a groomer you can trust, seeing their real work and booking a time
          should never be a guessing game.
        </p>
        <p>
          Coiffer brings it all together in one place: real Experts, real work and real
          availability, with payments that protect both sides. Experts stay independent and in
          control of their craft. We simply make it easier for the right people to find each other.
        </p>
      </section>

      {/* ---------- What you get ---------- */}
      <section className="AboutSection AboutAlt">
        <h2>What you get with Coiffer</h2>
        <div className="AboutGrid">
          {FEATURES.map(({ Icon, title, text }) => (
            <div className="AboutCard" key={title}>
              <span className="AboutIcon">
                <Icon />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="AboutSection">
        <h2>How it works</h2>
        <div className="AboutSteps">
          {STEPS.map((step, i) => (
            <div className="AboutStep" key={step.title}>
              <span className="AboutStepNum">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Who it's for ---------- */}
      <section className="AboutSection AboutAlt">
        <h2>Made for both sides of the chair</h2>
        <div className="AboutAudience">
          <div className="AboutAudienceCard">
            <h3>For clients</h3>
            <ul>
              {CLIENT_POINTS.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <Link to="/map" className="AboutBtn">
              Open the map
            </Link>
          </div>

          <div className="AboutAudienceCard AboutAudienceCard--dark">
            <h3>For Experts</h3>
            <ul>
              {EXPERT_POINTS.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p className="AboutNote">Experts join Coiffer by invitation.</p>
            <Link to="/invite" className="AboutBtn AboutBtn--light">
              Join as an Expert
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}