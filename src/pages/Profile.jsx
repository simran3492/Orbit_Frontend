import React, { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { dummyPostsData, dummyUserData } from '../assets/assets'
import { useEffect } from 'react'
import Loading from '../components/Loading'
import UserProfileInfo from '../components/UserProfileInfo'
import PostCard from '../components/PostCard'
import moment from 'moment'
import ProfileModal from '../components/ProfileModal'
import { useAuth } from '@clerk/clerk-react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { useSelector } from 'react-redux'
import { FileText, Image, Heart, PlusCircle, Camera, Search } from 'lucide-react'

const Profile = () => {

  const currentUser = useSelector((state) => state.user.value)

  const {getToken} = useAuth()
  const {profileId} = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [posts, setPosts] = useState([])
  const [activeTab, setActiveTab] = useState('posts')
  const [showEdit, setShowEdit] = useState(false)

  const fetchUser = async (profileId) => {
    const token = await getToken()
    try {
      const { data } = await api.post(`/api/user/profiles`, {profileId}, {
        headers: {Authorization: `Bearer ${token}`}
      })
      if(data.success){
        setUser(data.profile)
        setPosts(data.posts)
      }else{
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    }
  }

  const getEmptyState = (tabName) => {
    const isOwnProfile = !profileId || profileId === currentUser._id
    
    const emptyStates = {
      'posts': {
        icon: FileText,
        title: isOwnProfile ? 'No posts yet' : `${user?.full_name?.split(' ')[0]} hasn't posted yet`,
        description: isOwnProfile 
          ? 'Share your thoughts, experiences, and connect with your network by creating your first post.'
          : `When ${user?.full_name?.split(' ')[0]} shares posts, they'll appear here.`,
        actionText: isOwnProfile ? 'Create Your First Post' : 'Discover Posts',
        actionOnClick: isOwnProfile ? () => navigate('/create-post') : () => navigate('/'),
        showAction: true
      },
      'media': {
        icon: Camera,
        title: isOwnProfile ? 'No media shared' : `${user?.full_name?.split(' ')[0]} hasn't shared any media`,
        description: isOwnProfile 
          ? 'Share photos and videos to make your profile more engaging and visual.'
          : `When ${user?.full_name?.split(' ')[0]} posts photos or videos, they'll appear here.`,
        actionText: isOwnProfile ? 'Share Your First Photo' : 'Explore Media',
        actionOnClick: isOwnProfile ? () => navigate('/create-post') : () => navigate('/'),
        showAction: isOwnProfile
      },
      'likes': {
        icon: Heart,
        title: isOwnProfile ? 'No liked posts yet' : `${user?.full_name?.split(' ')[0]} hasn't liked any posts`,
        description: isOwnProfile 
          ? 'Posts you like will appear here. Start exploring and engaging with content you enjoy.'
          : `When ${user?.full_name?.split(' ')[0]} likes posts, they may appear here based on privacy settings.`,
        actionText: isOwnProfile ? 'Discover Posts to Like' : 'Find Interesting Content',
        actionOnClick: () => navigate('/'),
        showAction: true
      }
    }

    const state = emptyStates[tabName]
    const IconComponent = state.icon

    return (
      <div className='flex flex-col items-center justify-center py-16 px-6'>
        <div className='w-20 h-20 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-6'>
          <IconComponent className='w-10 h-10 text-indigo-600'/>
        </div>
        <h3 className='text-xl font-semibold text-slate-800 mb-3 text-center'>{state.title}</h3>
        <p className='text-slate-600 text-center max-w-md mb-6 leading-relaxed'>{state.description}</p>
        {state.showAction && (
          <button 
            onClick={state.actionOnClick}
            className='px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-lg font-medium transition-all duration-200 active:scale-95 shadow-lg hover:shadow-xl'
          >
            {state.actionText}
          </button>
        )}
      </div>
    )
  }

  useEffect(()=>{
    if(profileId){
      fetchUser(profileId)
    }else{
      fetchUser(currentUser._id)
    }
  },[profileId, currentUser])

  const postsWithMedia = posts.filter((post)=>post.image_urls.length > 0)
  const hasContent = {
    posts: posts.length > 0,
    media: postsWithMedia.length > 0,
    likes: false // You'll need to implement likes data
  }

  return user ? (
    <div className='relative h-full overflow-y-scroll bg-gray-50 p-6'>
      <div className='max-w-3xl mx-auto'>
        {/* Profile Card */}
        <div className='bg-white rounded-2xl shadow overflow-hidden'>
          {/* Cover Photo */}
          <div className='h-40 md:h-56 bg-gradient-to-r from-indigo-200 via-purple-200 to-pink-200'>
            {user.cover_photo && <img src={user.cover_photo} alt='' className='w-full h-full object-cover'/>}
          </div>
          {/* User Info */}
          <UserProfileInfo user={user} posts={posts} profileId={profileId} setShowEdit={setShowEdit}/>
        </div>

        {/* Tabs */}
        <div className='mt-6'>
          <div className='bg-white rounded-xl shadow p-1 flex max-w-md mx-auto'>
            {["posts", "media", "likes"].map((tab)=>(
              <button onClick={()=> setActiveTab(tab)} key={tab} className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${activeTab === tab ? "bg-indigo-600 text-white" : "text-gray-600 hover:text-gray-900"}`}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className='mt-6'>
            {/* Posts Tab */}
            {activeTab === 'posts' && (
              <div>
                {hasContent.posts ? (
                  <div className='flex flex-col items-center gap-6'>
                    {posts.map((post)=> <PostCard key={post._id} post={post}/>)}
                  </div>
                ) : (
                  <div className='bg-white rounded-lg shadow-sm border border-gray-200'>
                    {getEmptyState('posts')}
                  </div>
                )}
              </div>
            )}

            {/* Media Tab */}
            {activeTab === 'media' && (
              <div>
                {hasContent.media ? (
                  <div className='flex flex-wrap gap-1'>
                    {postsWithMedia.map((post)=>(
                      <React.Fragment key={post._id}>
                        {post.image_urls.map((image, index)=>(
                          <Link target='_blank' to={image} key={index} className='relative group'>
                            <img src={image} className='w-64 aspect-video object-cover rounded-lg hover:scale-105 transition-transform duration-200' alt="" />
                            <div className='absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 rounded-lg'></div>
                            <p className='absolute bottom-2 right-2 text-xs p-2 px-3 bg-black/70 backdrop-blur-sm text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300'>
                              {moment(post.createdAt).fromNow()}
                            </p>
                          </Link>
                        ))}
                      </React.Fragment>
                    ))}
                  </div>
                ) : (
                  <div className='bg-white rounded-lg shadow-sm border border-gray-200'>
                    {getEmptyState('media')}
                  </div>
                )}
              </div>
            )}

            {/* Likes Tab */}
            {activeTab === 'likes' && (
              <div className='bg-white rounded-lg shadow-sm border border-gray-200'>
                {getEmptyState('likes')}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Edit Profile Modal */}
      {showEdit && <ProfileModal setShowEdit={setShowEdit}/>}
    </div>
  ) : (<Loading />)
}

export default Profile