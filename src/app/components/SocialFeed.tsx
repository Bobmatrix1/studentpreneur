import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Share2, Eye, Send } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Card } from './ui/card';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { collection, addDoc, getDocs, query, orderBy, updateDoc, doc, increment } from 'firebase/firestore';
import { db } from '../../utils/firebase';

interface SocialFeedProps {
  user: any;
}

export default function SocialFeed({ user }: SocialFeedProps) {
  const [posts, setPosts] = useState<any[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const q = query(collection(db, "posts"), orderBy("timestamp", "desc"));
      const querySnapshot = await getDocs(q);
      const fetchedPosts = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(fetchedPosts);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) {
      toast.error('Please write something');
      return;
    }

    setPosting(true);
    try {
      const newPost = {
        content: newPostContent,
        type: 'text',
        userId: user.uid,
        userName: user.name,
        userAvatar: user.name?.[0]?.toUpperCase(), // Simple avatar logic
        timestamp: new Date().toISOString(),
        likes: 0,
        comments: 0,
        views: 0,
        mediaUrl: null // For now, no media
      };

      const docRef = await addDoc(collection(db, "posts"), newPost);
      
      setPosts([{ ...newPost, id: docRef.id }, ...posts]);
      setNewPostContent('');
      toast.success('Post created!');
    } catch (error) {
      console.error("Error creating post:", error);
      toast.error('Failed to create post');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, {
        likes: increment(1)
      });
      
      // Optimistically update UI
      setPosts(posts.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + 1 } : p));
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-pink-500"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black to-purple-950/20">
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Create Post */}
        <Card className="bg-gray-900/50 border-gray-800 p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 flex items-center justify-center flex-shrink-0">
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <Textarea
                placeholder="What's on your mind?"
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                className="bg-gray-800/50 border-gray-700 text-white resize-none"
                rows={3}
              />
              <div className="flex justify-end mt-2">
                <Button
                  onClick={handleCreatePost}
                  disabled={posting || !newPostContent.trim()}
                  className="bg-gradient-to-r from-pink-600 to-orange-600 hover:from-pink-700 hover:to-orange-700"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {posting ? 'Posting...' : 'Post'}
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Posts Feed */}
        {posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400">No posts yet. Be the first to post!</p>
          </div>
        ) : (
          posts.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="bg-gray-900/50 border-gray-800 overflow-hidden hover:border-pink-500/30 transition-all">
                <div className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                      {post.userName?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-medium">{post.userName || 'User'}</p>
                          <p className="text-xs text-gray-400">
                            {post.timestamp ? new Date(post.timestamp).toLocaleDateString() : ''} at{' '}
                            {post.timestamp ? new Date(post.timestamp).toLocaleTimeString() : ''}
                          </p>
                        </div>
                        {/* 
                        <div className="flex items-center gap-1 text-pink-500">
                          <span className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></span>
                          <span className="text-xs">LIVE</span>
                        </div>
                        */}
                      </div>
                    </div>
                  </div>

                  <p className="text-white mb-4">{post.content}</p>

                  {post.mediaUrl && (
                    <img
                      src={post.mediaUrl}
                      alt="Post media"
                      className="w-full rounded-lg mb-4"
                    />
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-gray-800">
                    <button
                      onClick={() => handleLike(post.id)}
                      className="flex items-center gap-2 text-gray-400 hover:text-pink-500 transition-colors"
                    >
                      <Heart className="w-5 h-5" />
                      <span>{post.likes || 0}</span>
                    </button>
                    <button className="flex items-center gap-2 text-gray-400 hover:text-blue-500 transition-colors">
                      <MessageCircle className="w-5 h-5" />
                      <span>{post.comments || 0}</span>
                    </button>
                    <button className="flex items-center gap-2 text-gray-400 hover:text-green-500 transition-colors">
                      <Share2 className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2 text-gray-400">
                      <Eye className="w-5 h-5" />
                      <span>{post.views || 0}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}