import "./friend.css";
import { useContext, useEffect, useState } from "react";
import api from "../../api";
import { useNavigate } from "react-router-dom";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import socket from "../../socket";

import { AuthContext } from "../context/AuthContext";
import { StaffAuthContext } from "../context/StaffAuthContext";
import ShareProfileModal from "../shareProfileModal/ShareProfileModal"; // adjust if your folder differs

const MAP_ROUTE = "/map"; // change to the route of your map page

export default function Friend() {
  const { user } = useContext(AuthContext);
  const { staff } = useContext(StaffAuthContext);

  const [friends, setFriends] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const navigate = useNavigate();
  const PF = "/assets/";

  const getImage = (img) => {
    if (!img) return PF + "person/noAvatar.png";
    if (img.startsWith("http")) return img;
    return PF + img;
  };

  useEffect(() => {
    const currentUser = user || staff;
    if (!currentUser?._id) return;

    const handleUsers = (users) => {
      setOnlineUsers(users.map((u) => String(u.userId)));
    };

    socket.on("getUsers", handleUsers);

    const requestOnlineUsers = () => socket.emit("requestOnlineUsers");
    socket.on("connect", requestOnlineUsers);
    if (socket.connected) requestOnlineUsers();

    return () => {
      socket.off("getUsers", handleUsers);
      socket.off("connect", requestOnlineUsers);
    };
  }, [user, staff]);

  useEffect(() => {
    const fetchFriends = async () => {
      if (!user && !staff) {
        console.log("No logged in user");
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        let res;
        if (user) {
          res = await api.get(`/api/user/${user._id}/groomers`);
        } else {
          res = await api.get(`/api/staff/${staff._id}/clients`);
        }
        setFriends(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    };

    fetchFriends();
  }, [user, staff]);

  // Only after loading finishes, so nothing flashes while the list is still arriving
  const showAction = !loading && !!(user || staff);
  const isEmpty = friends.length === 0;

  return (
    <div className="friend-list">
      <div className="friend-list-header">
        <div className="btnAndText">
          <button className="friendBackbtn" onClick={() => navigate(-1)}>
            <ChevronLeftIcon />
          </button>
          <h3>{user ? "My Groomers" : "My Clients"}</h3>
        </div>

        <span className="friend-count">{friends.length}</span>
      </div>

      {showAction && (
        <div className={`friend-action ${isEmpty ? "friend-action--empty" : ""}`}>
          {isEmpty && (
            <p className="friend-action-text">
              {user ? "Search the map to scout groomers" : "Share your link to gain clients"}
            </p>
          )}

          <button
            type="button"
            className="friend-action-btn"
            onClick={user ? () => navigate(MAP_ROUTE) : () => setShareOpen(true)}
          >
            {user ? "Open the map" : "Share my profile"}
          </button>
        </div>
      )}

      {friends.map((friend) => {
        const isOnline = onlineUsers.includes(String(friend._id));

        return (
          <div
            key={friend._id}
            className="friend-row"
            onClick={() => {
              if (user) {
                navigate(`/staffprofile/${friend._id}`);
              } else {
                navigate(`/userprofile/${friend.username}`);
              }
            }}
          >
            <div className="friend-avatar-wrap">
              <img src={getImage(friend.profilePicture)} alt="" className="friend-avatar" />
              <span className={`status-dot ${isOnline ? "online" : "offline"}`}></span>
            </div>

            <div className="friend-info">
              <p className="friend-name">{friend.username}</p>
              <p className="friend-status">{user ? friend.role : "Client"}</p>
            </div>
          </div>
        );
      })}

      {shareOpen && staff && (
        <ShareProfileModal
          url={`${window.location.origin}/staffprofile/${staff._id}`}
          name={staff.username}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}