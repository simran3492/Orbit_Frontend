import React, { useState } from 'react'
import { dummyConnectionsData } from '../assets/assets'
import { Eye, MessageSquare, Users, UserPlus, MessageCircle, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

// Empty State Component for Messages
const EmptyMessagesState = ({ onFindPeople }) => {
  return (
    <div className='bg-white rounded-xl shadow p-8 text-center max-w-md mx-auto mt-12'>
      <div className='flex flex-col items-center space-y-6'>
        <div className='w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center'>
          <MessageCircle className='w-10 h-10 text-gray-400'/>
        </div>
        <div className='space-y-3'>
          <h3 className='text-xl font-semibold text-gray-800'>No connections yet</h3>
          <p className='text-gray-600 text-sm max-w-sm leading-relaxed'>
            Start building your network by connecting with friends and family to begin conversations.
          </p>
        </div>
        <div className='flex flex-col gap-3 w-full max-w-xs'>
          <button 
            onClick={onFindPeople}
            className='inline-flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium'
          >
            <UserPlus className='w-4 h-4'/>
            Find People
          </button>
        </div>
      </div>
    </div>
  )
}

const Messages = () => {
  const { connections } = useSelector((state) => state.connections)
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredConnections, setFilteredConnections] = useState(connections || [])

  const handleFindPeople = () => {
    // Navigate to your discover/people page - adjust the route as needed
    navigate('/discover') // Change this to your actual route
  }

  // Filter connections based on search term
  const handleSearch = (term) => {
    setSearchTerm(term)
    if (!connections) {
      setFilteredConnections([])
      return
    }
    
    if (term.trim() === '') {
      setFilteredConnections(connections)
    } else {
      const filtered = connections.filter(user =>
        user.full_name.toLowerCase().includes(term.toLowerCase()) ||
        user.username.toLowerCase().includes(term.toLowerCase()) ||
        (user.bio && user.bio.toLowerCase().includes(term.toLowerCase()))
      )
      setFilteredConnections(filtered)
    }
  }

  const clearSearch = () => {
    setSearchTerm('')
    setFilteredConnections(connections || [])
  }

  // Update filtered connections when connections change
  React.useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredConnections(connections || [])
    } else {
      handleSearch(searchTerm)
    }
  }, [connections])

  return (
    <div className='min-h-screen relative bg-slate-50'>
      <div className='max-w-6xl mx-auto p-6'>
        {/* Title */}
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-slate-900 mb-2'>Messages</h1>
          <p className='text-slate-600'>Talk to your friends and family</p>
        </div>

        {/* Search Bar - Only show if there are connections */}
        {connections && connections.length > 0 && (
          <div className='mb-6'>
            <div className='relative max-w-xl'>
              <div className='absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'>
                <Search className='h-4 w-4 text-gray-400' />
              </div>
              <input
                type='text'
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className='block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500'
                placeholder='Search people...'
              />
              {searchTerm && (
                <div className='absolute inset-y-0 right-0 pr-3 flex items-center'>
                  <button
                    onClick={clearSearch}
                    className='p-1 rounded-full hover:bg-gray-100 transition-colors'
                  >
                    <X className='h-4 w-4 text-gray-400 hover:text-gray-600' />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Search Results Info */}
        {connections && connections.length > 0 && searchTerm && (
          <div className='mb-4'>
            <p className='text-sm text-gray-600'>
              {filteredConnections.length === 0 
                ? `No results found for "${searchTerm}"` 
                : `Found ${filteredConnections.length} result${filteredConnections.length !== 1 ? 's' : ''} for "${searchTerm}"`
              }
            </p>
          </div>
        )}

        {/* Connected Users or Empty State */}
        {connections && connections.length > 0 ? (
          <>
            {filteredConnections.length > 0 ? (
              <div className='flex flex-col gap-3'>
                {filteredConnections.map((user) => (
                  <div key={user._id} className='max-w-xl flex flex-wrap gap-5 p-6 bg-white shadow rounded-md'>
                    <img src={user.profile_picture} alt="" className='rounded-full size-12 mx-auto'/>
                    <div className='flex-1'>
                      <p className='font-medium text-slate-700'>{user.full_name}</p>
                      <p className='text-slate-500'>@{user.username}</p>
                      <p className='text-sm text-gray-600'>{user.bio}</p>
                    </div>
                    
                    <div className='flex flex-col gap-2 mt-4'>
                      <button 
                        onClick={() => navigate(`/messages/${user._id}`)} 
                        className='size-10 flex items-center justify-center text-sm rounded bg-slate-100 hover:bg-slate-200 text-slate-800 active:scale-95 transition cursor-pointer gap-1'
                      >
                        <MessageSquare className="w-4 h-4"/>
                      </button>
                      
                      <button 
                        onClick={() => navigate(`/profile/${user._id}`)} 
                        className='size-10 flex items-center justify-center text-sm rounded bg-slate-100 hover:bg-slate-200 text-slate-800 active:scale-95 transition cursor-pointer'
                      >
                        <Eye className="w-4 h-4"/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : searchTerm ? (
              // No search results
              <div className='bg-white rounded-xl shadow p-8 text-center max-w-md mx-auto'>
                <div className='flex flex-col items-center space-y-4'>
                  <div className='w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center'>
                    <Search className='w-8 h-8 text-gray-400'/>
                  </div>
                  <div className='space-y-2'>
                    <h3 className='text-lg font-semibold text-gray-800'>No matches found</h3>
                    <p className='text-gray-600 text-sm'>
                      Try adjusting your search or browse all your connections
                    </p>
                  </div>
                  <button 
                    onClick={clearSearch}
                    className='text-indigo-600 hover:text-indigo-800 text-sm font-medium'
                  >
                    Clear search
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <EmptyMessagesState onFindPeople={handleFindPeople} />
        )}
      </div>
    </div>
  )
}

export default Messages