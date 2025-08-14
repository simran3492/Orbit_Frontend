
import React, { useState } from 'react'
import { BadgeCheck, Heart, MessageCircle, Share2, Users, UserPlus } from 'lucide-react'
import moment from 'moment'
import { dummyUserData } from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux';
import { useAuth } from '@clerk/clerk-react'
import api from '../api/axios'
import toast from 'react-hot-toast'

// Individual PostCard Component
const PostCard = ({post}) => {
    const postWithHashtags = post.content.replace(/(#\w+)/g, '<span class="text-indigo-600">$1</span>')
    const [likes, setLikes] = useState(post.likes_count)
    const currentUser = useSelector((state) => state.user.value)
    
    const { getToken } = useAuth()
    
    const handleLike = async () => {
        try {
            const { data } = await api.post(`/api/post/like`, {postId: post._id}, {headers: { Authorization: `Bearer ${await getToken()}` }})
            
            if (data.success){
               toast.success(data.message)
                setLikes(prev =>{
                if(prev.includes(currentUser._id)){
                    return prev.filter(id=> id !== currentUser._id)
                }else{
                    return [...prev, currentUser._id]
                }
               })
            }else{
                toast(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }
    
    const navigate = useNavigate()
   
    return (
        <div className='bg-white rounded-xl shadow p-4 space-y-4 w-full max-w-2xl'>
            {/* User Info */}
            <div onClick={()=> navigate('/profile/' + post.user._id)} className='inline-flex items-center gap-3 cursor-pointer'>
                <img src={post.user.profile_picture} alt="" className='w-10 h-10 rounded-full shadow'/>
                <div>
                    <div className='flex items-center space-x-1'>
                        <span>{post.user.full_name}</span>
                        <BadgeCheck className='w-4 h-4 text-blue-500'/>
                    </div>
                    <div className='text-gray-500 text-sm'>@{post.user.username} • {moment(post.createdAt).fromNow()}</div>
                </div>
            </div>
            
            {/* Content */}
            {post.content && <div className='text-gray-800 text-sm whitespace-pre-line' dangerouslySetInnerHTML={{__html: postWithHashtags}}/>}
            
            {/* Images */}
            <div className='grid grid-cols-2 gap-2'>
                {post.image_urls.map((img, index)=>(
                    <img src={img} key={index} className={`w-full h-48 object-cover rounded-lg ${post.image_urls.length === 1 && 'col-span-2 h-auto'}`} alt="" />
                ))}
            </div>
            
            {/* Actions */}
            <div className='flex items-center gap-4 text-gray-600 text-sm pt-2 border-t border-gray-300'>
                <div className='flex items-center gap-1'>
                    <Heart className={`w-4 h-4 cursor-pointer ${likes.includes(currentUser._id) && 'text-red-500 fill-red-500'}`} onClick={handleLike}/>
                    <span>{likes.length}</span>
                </div>
                <div className='flex items-center gap-1'>
                    <MessageCircle className="w-4 h-4"/>
                    <span>{12}</span>
                </div>
                <div className='flex items-center gap-1'>
                    <Share2 className="w-4 h-4"/>
                    <span>{7}</span>
                </div>
            </div>
        </div>
    )
}

// Empty State Component
const EmptyPostsState = ({ onFindPeople, onCreatePost, onAddStory }) => {
    return (
        <div className='bg-white rounded-xl shadow p-8 w-full max-w-2xl text-center mt-8'>
            <div className='flex flex-col items-center space-y-6'>
                <div className='w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center'>
                    <Users className='w-10 h-10 text-gray-400'/>
                </div>
                <div className='space-y-3'>
                    <h3 className='text-xl font-semibold text-gray-800'>No posts to show</h3>
                    <p className='text-gray-600 text-sm max-w-md leading-relaxed'>
                        Follow and make connections to see posts by people in your network. You can also create your own content to get started!
                    </p>
                </div>
                <div className='flex flex-col sm:flex-row gap-3 w-full max-w-sm'>
                    <button 
                        onClick={onFindPeople}
                        className='flex-1 inline-flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium'
                    >
                        <UserPlus className='w-4 h-4'/>
                        Find People
                    </button>
                    <button 
                        onClick={onCreatePost}
                        className='flex-1 inline-flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-lg hover:bg-green-700 transition-colors font-medium'
                    >
                        <MessageCircle className='w-4 h-4'/>
                        Create Post
                    </button>
                </div>
                <button 
                    onClick={onAddStory}
                    className='inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors text-sm font-medium'
                >
                    <div className='w-6 h-6 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center'>
                        <span className='text-white text-xs font-bold'>+</span>
                    </div>
                    Add Story
                </button>
            </div>
        </div>
    )
}

// PostsList Component - Main component that handles conditional rendering
const PostsList = ({ posts, onFindPeople, onCreatePost, onAddStory }) => {
    if (!posts || posts.length === 0) {
        return <EmptyPostsState onFindPeople={onFindPeople} onCreatePost={onCreatePost} onAddStory={onAddStory} />
    }
    
    return (
        <div className='space-y-6'>
            {posts.map((post) => (
                <PostCard key={post._id} post={post} />
            ))}
        </div>
    )
}

// Export all components
export { PostCard, EmptyPostsState, PostsList }
export default PostCard