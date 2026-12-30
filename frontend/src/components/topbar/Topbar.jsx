import './topbar.css';
import HomeFilledIcon from '@mui/icons-material/HomeFilled';
import CollectionsIcon from '@mui/icons-material/Collections';
import MailIcon from '@mui/icons-material/Mail';
import CircleNotificationsIcon from '@mui/icons-material/CircleNotifications';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import Menu from "../../components/menu/Menu";
import api from "../../api";
import socket from "../../socket";
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useContext, useEffect, useState } from "react";
import { AuthContext } from '../context/AuthContext';
import { StaffAuthContext } from '../context/StaffAuthContext';

export default function Topbar() {
    const {user} = useContext(AuthContext);
    const {staff} = useContext(StaffAuthContext);
    const PF = "/assets/";

    const currentUser = user || staff;

    const [notificationCount, setNotificationCount] = useState(0);
    const [messageCount, setMessageCount] = useState(0);
    const [postCount, setPostCount] = useState(0);

    useEffect(() => {
        if (!currentUser?._id) return;
        socket.emit("addUser", currentUser._id);
    }, [currentUser]);

    useEffect(() => {
        const handleNotification = () => {
            setNotificationCount((prev) => prev + 1);
        };

        // Don't bump the badge while the user is already in /messenger
        const handleIncomingMessage = () => {
            if (window.location.pathname === "/messenger") return;
            setMessageCount((prev) => prev + 1);
        };

        socket.on("getNotification", handleNotification);
        socket.on("getMessage", handleIncomingMessage);

        return () => {
            socket.off("getNotification", handleNotification);
            socket.off("getMessage", handleIncomingMessage);
        };
    }, []);

    useEffect(() => {
        if (!currentUser?._id) return;

        const fetchPostCount = async () => {
            try {
                const res = await api.get(`/api/post/count/${currentUser._id}`);
                setPostCount(res.data.count);
            } catch (err) {
                console.log("Failed to fetch post count:", err);
            }
        };

        fetchPostCount();
    }, [currentUser]);

    useEffect(() => {
        if (!currentUser?._id) return;

        const fetchUnreadMessageCount = async () => {
            try {
                const res = await api.get(`/api/message/unread/${currentUser._id}`);
                setMessageCount(res.data.count);
            } catch (err) {
                console.log("Failed to fetch unread message count:", err);
            }
        };

        fetchUnreadMessageCount();

        // Messenger tells Topbar when messages have been read
        window.addEventListener("messagesRead", fetchUnreadMessageCount);

        return () => {
            window.removeEventListener("messagesRead", fetchUnreadMessageCount);
        };
    }, [currentUser]);

    useEffect(() => {
        if (!currentUser?._id) return;

        const loadBadges = async () => {
            try {
                const res = await api.get(`/api/notification/unread/${currentUser._id}`);
                setNotificationCount(res.data.count);
            } catch (err) {
                console.log(err);
            }
        };

        loadBadges();
    }, [currentUser]);

    const [navHidden, setNavHidden] = useState(false);
    const { pathname } = useLocation();

    // Hide the bottom bar on scroll down, show it on scroll up
    useEffect(() => {
        const lastPositions = new WeakMap();

        const handleScroll = (e) => {
            const el = e.target === document ? document.scrollingElement : e.target;
            const max = el.scrollHeight - el.clientHeight;
            const y = Math.min(Math.max(el.scrollTop, 0), max); // ignore iOS bounce
            const change = y - (lastPositions.get(el) ?? 0);
            if (Math.abs(change) < 8) return;
            setNavHidden(change > 0 && y > 60);
            lastPositions.set(el, y);
        };

        // "true" also catches pages that scroll inside their own container
        window.addEventListener("scroll", handleScroll, true);
        return () => window.removeEventListener("scroll", handleScroll, true);
    }, []);

    // Always show the bar on a new page
    useEffect(() => {
        setNavHidden(false);
    }, [pathname]);

    const getImage = (img) => {
        if (!img) return PF + "person/noAvatar.png";
        if (img.startsWith("http")) return img;
        return PF + img;
    };

    const markPostsViewed = () => {
        setPostCount(0);
        if (currentUser?._id) {
            api.put(`/api/post/mark-viewed/${currentUser._id}`).catch(console.error);
        }
    };

    const navItems = [
        { to: "/home", label: "Home", Icon: HomeFilledIcon },
        { to: "/feed", label: "Feed", Icon: CollectionsIcon, count: postCount, onClick: markPostsViewed },
        { to: "/messenger", label: "Messages", Icon: MailIcon, count: messageCount, onClick: () => setMessageCount(0) },
        { to: "/store", label: "Store", Icon: StorefrontRoundedIcon },
        { to: "/notification", label: "Alerts", Icon: CircleNotificationsIcon, count: notificationCount, onClick: () => setNotificationCount(0) },
    ];

    return (
        <>
            <div className='TopbarContainer'>
                <Link to="/">
                    <div className='TopbarLeft'>
                        <img src="/assets/coiffer-logo-white.png" alt="Coiffer" className='Logo'/>
                    </div>
                </Link>
                <div className="TopbarRightGroup">
                    <Link
                        to={
                            user?.username
                                ? `/userprofile/${user.username}`
                                : staff?._id
                                ? `/staffprofile/${staff._id}`
                                : "/login"
                        }
                        className="TopbarRight"
                    >
                        <img
                            src={getImage(currentUser?.profilePicture)}
                            alt=""
                            className="TopbarImg"
                        />
                    </Link>
                    <Menu />
                </div>
            </div>

            {/* Kept outside TopbarContainer so it can stick to the screen bottom */}
            <nav className={navHidden ? "BottomNav BottomNav--hidden" : "BottomNav"}>
                {navItems.map(({ to, label, Icon, count, onClick }) => (
                    <NavLink key={to} to={to} onClick={onClick} className="BottomNavItem" aria-label={label}>
                        <span className="BottomNavIcon">
                            <Icon />
                            {count > 0 && (
                                <span className="BottomNavBadge">
                                    {count > 99 ? "99+" : count}
                                </span>
                            )}
                        </span>
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>
        </>
    );
}
