import React, { createContext, useContext, useEffect, useState } from "react";
import io from "socket.io-client";
import { useAuth } from "@clerk/clerk-react"; // Assuming you use Clerk for auth

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

const socket = io("https://orbit-server-5z4v.onrender.com", {
  transports: ["websocket"],
  autoConnect: false, // Don't connect immediately
});

export const SocketProvider = ({ children }) => {
  const { userId } = useAuth(); // Get the current user's ID

  useEffect(() => {
    if (!userId) return;

    socket.connect();

    // Register user with the server
    socket.emit("register", userId);

    return () => {
      socket.disconnect();
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
};