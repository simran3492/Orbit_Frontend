// src/pages/Calls.jsx

import React, { useEffect, useState } from "react";
import { Phone, Search, X, Users, Zap, Loader } from "lucide-react";
import { useSelector } from 'react-redux';
import CallConnectionCard from "./ConnectionItem";
import { useNavigate } from 'react-router';
import { useSocket } from '../features/call/SocketContext';
import { useAuth } from '@clerk/clerk-react';

const Calls = () => {
    const { connections } = useSelector((state) => state.connections);
    const [searchTerm, setSearchTerm] = useState("");
    const [filteredConnections, setFilteredConnections] = useState([]);
    const [activeCallUserId, setActiveCallUserId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const socket = useSocket();
    const navigate = useNavigate();
    const { userId: selfId } = useAuth();
    const [isSearching, setIsSearching] = useState(false);

    const handleRandomCall = () => {
        // Its only job is to take the user to the random call page.
        navigate('/random-call');
        setIsModalOpen(false);
    };

    const openModal = () => {
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };

    // Filter connections based on search term
    useEffect(() => {
        if (!searchTerm.trim()) {
            setFilteredConnections(connections);
        } else {
            const lowercasedSearchTerm = searchTerm.toLowerCase();
            const filtered = connections.filter((user) =>
                user.full_name.toLowerCase().includes(lowercasedSearchTerm) ||
                user.username.toLowerCase().includes(lowercasedSearchTerm) ||
                user.bio?.toLowerCase().includes(lowercasedSearchTerm)
            );
            setFilteredConnections(filtered);
        }
    }, [searchTerm, connections]);

    const clearSearch = () => {
        setSearchTerm("");
    };

    const handleInitiateCall = (userId) => {
        setActiveCallUserId(userId);
    };

    const handleEndCall = () => {
        setActiveCallUserId(null);
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="max-w-6xl mx-auto p-4 md:p-6">
                {/* Header Section */}
                <div className="mb-6 md:mb-8">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <Phone className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Calls</h1>
                            <p className="text-slate-600 text-sm md:text-base">
                                Start a voice or video call with your connections
                            </p>
                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative max-w-md">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search connections..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-10 py-3 border border-slate-200 rounded-xl bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 shadow-sm"
                        />
                        {searchTerm && (
                            <button
                                onClick={clearSearch}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                            >
                                <X className="h-5 w-5 text-slate-400 hover:text-slate-600" />
                            </button>
                        )}
                    </div>

                    {/* Results Counter */}
                    <div className="flex items-center gap-2 mt-4">
                        <Users className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-600">
                            {filteredConnections.length} connection{filteredConnections.length !== 1 ? 's' : ''}
                            {searchTerm && ` found for "${searchTerm}"`}
                        </span>
                    </div>
                </div>

                {/* Connections List */}
                {filteredConnections.length > 0 ? (
                    <div className="flex flex-col gap-4">
                        {filteredConnections.map((user) => (
                            // The large block of JSX is replaced by our new, self-contained component
                            <CallConnectionCard key={user._id} user={user} activeCallUserId={activeCallUserId}
                                onInitiateCall={handleInitiateCall}
                                onEndCall={handleEndCall} />
                        ))}
                    </div>
                ) : (
                    /* No Results State */
                    <div className="text-center py-16">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Users className="w-10 h-10 text-slate-400" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                            {searchTerm ? 'No connections found' : 'No connections available'}
                        </h3>
                        <p className="text-slate-600 max-w-md mx-auto">
                            {searchTerm
                                ? `We couldn't find any connections matching "${searchTerm}". Try adjusting your search.`
                                : 'You don\'t have any connections yet. Connect with people to start making calls.'
                            }
                        </p>
                        {searchTerm && (
                            <button
                                onClick={clearSearch}
                                className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200"
                            >
                                Clear search
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Floating Random Call Button */}
            <button
                onClick={openModal}
                disabled={!!activeCallUserId}
                className="fixed bottom-6 right-6 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold rounded-full shadow-lg hover:scale-105 transform transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed z-50 hover:shadow-xl"
            >
                <Zap className="w-5 h-5" />
                Random Call
            </button>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-100">
                        <div className="p-6">
                            {/* Modal Header */}
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-gradient-to-r from-purple-100 to-indigo-100 rounded-lg">
                                    <Zap className="w-6 h-6 text-purple-600" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">Random Call</h2>
                            </div>

                            {/* Modal Content */}
                            <p className="text-slate-600 mb-6 leading-relaxed">
                                We'll match you with a random person so you can talk and make new friends! 
                                This is a great way to meet interesting people from around the world and expand your network.
                            </p>

                            {/* Modal Actions */}
                            <div className="flex gap-3">
                                <button
                                    onClick={closeModal}
                                    className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 font-semibold rounded-lg hover:bg-slate-200 transition-colors duration-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleRandomCall}
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold rounded-lg hover:scale-105 transform transition-all duration-200 shadow-lg"
                                >
                                    Start Call
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Calls;