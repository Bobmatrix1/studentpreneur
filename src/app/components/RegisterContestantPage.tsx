import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';
import ReactCrop, { type Crop, type PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Upload, Camera, ImageIcon, Crop as CropIcon, ImagePlus, ArrowLeft } from 'lucide-react';

interface RegisterContestantPageProps {
  user: any;
  onBack?: () => void;
}

function centerAspectCrop(mediaWidth: number, mediaHeight: number, aspect: number) {
  return centerCrop(
    makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  )
}

export default function RegisterContestantPage({ user, onBack }: RegisterContestantPageProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    nickname: '',
    university: '',
    department: '',
    businessType: '',
    whatsapp: '',
    email: user.email || '',
    bio: ''
  });

  const [imgSrc, setImgSrc] = useState('');
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [openCropModal, setOpenCropModal] = useState(false);
  const [croppedImageBlob, setCroppedImageBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  
  const imgRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const handleGoBack = async () => {
    if (onBack) {
      onBack();
    } else {
      // Fallback: Reset role in DB if onBack is not passed
      try {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, {
          role: null
        });
      } catch (error) {
        toast.error("Error navigating back");
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    
    if (id === 'whatsapp') {
      // Only allow numbers
      if (value !== '' && !/^\d+$/.test(value)) return;
    }

    if (id === 'bio') {
      const words = value.trim().split(/\s+/).filter(Boolean);
      if (words.length > 100) return;
    }
    
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setCrop(undefined);
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImgSrc(reader.result?.toString() || '');
        setOpenCropModal(true);
      });
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    setCrop(centerAspectCrop(width, height, 1));
  };

  const handleCropComplete = async () => {
    if (completedCrop && imgRef.current && previewCanvasRef.current) {
      const image = imgRef.current;
      const canvas = previewCanvasRef.current;
      const crop = completedCrop;

      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) return;

      const pixelRatio = window.devicePixelRatio;
      canvas.width = crop.width * pixelRatio;
      canvas.height = crop.height * pixelRatio;

      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.imageSmoothingQuality = 'high';

      ctx.drawImage(
        image,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width,
        crop.height,
      );

      canvas.toBlob((blob) => {
        if (!blob) return;
        setCroppedImageBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        setOpenCropModal(false);
      }, 'image/jpeg');
    }
  };

  const uploadToCloudinary = async (blob: Blob) => {
    const data = new FormData();
    data.append('file', blob);
    data.append('upload_preset', 'studentpreneur');
    
    const cloudName = 'drivga8nv'; 
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: data
    });

    if (!response.ok) throw new Error('Failed to upload image');
    const result = await response.json();
    return result.secure_url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!croppedImageBlob) {
      toast.error("Please upload and crop a profile picture");
      setLoading(false);
      return;
    }

    try {
      const profileUrl = await uploadToCloudinary(croppedImageBlob);
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        role: 'contestant',
        ...formData,
        profileUrl,
        votes: 0,
        profileViews: 0,
        updatedAt: new Date().toISOString()
      });

      toast.success("Registration complete!");
    } catch (error) {
      console.error("Error registering contestant:", error);
      toast.error("Failed to register");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-black via-purple-950 to-black p-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl"
      >
        <Card className="bg-gray-900/50 border-gray-800 backdrop-blur">
          <CardHeader className="text-center relative">
            <button 
              onClick={handleGoBack}
              className="absolute left-4 top-4 text-gray-400 hover:text-white flex items-center gap-1 text-sm transition-colors z-10"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <CardTitle className="text-4xl font-extrabold bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent pb-2">
              Contestant Profile
            </CardTitle>
            <CardDescription className="text-gray-300 text-lg">
              Create your contestant card
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Profile Image Upload */}
              <div className="flex flex-col items-center gap-4">
                <div 
                  className="group relative w-40 h-40 rounded-full border-2 border-dashed border-gray-600 flex items-center justify-center overflow-hidden bg-gray-800 cursor-pointer hover:border-pink-500 transition-all duration-300"
                  onClick={() => document.getElementById('profile-upload')?.click()}
                >
                  {previewUrl ? (
                    <>
                      <img src={previewUrl} alt="Profile Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Camera className="w-8 h-8 text-white" />
                      </div>
                    </>
                  ) : (
                    <div className="text-center text-gray-400 group-hover:text-pink-500 transition-colors">
                      <div className="bg-gray-700 p-4 rounded-full mb-2 inline-block group-hover:bg-gray-600">
                        <ImagePlus className="w-10 h-10" />
                      </div>
                      <p className="text-sm font-medium">Add Photo</p>
                    </div>
                  )}
                  <input 
                    id="profile-upload" 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={onSelectFile}
                  />
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-800/50 px-3 py-1 rounded-full">
                  <Upload className="w-3 h-3" />
                  <span>Click to upload & crop your profile picture</span>
                </div>
              </div>

              {/* Personal Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-white">Full Name (Back of Card)</Label>
                  <Input
                    id="fullName"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    required
                    className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nickname" className="text-white">Nickname / Brand Name (Front)</Label>
                  <Input
                    id="nickname"
                    placeholder="Enter your nickname"
                    value={formData.nickname}
                    onChange={handleInputChange}
                    required
                    className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                  />
                </div>
              </div>

              {/* Education */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="university" className="text-white">University</Label>
                  <Input
                    id="university"
                    placeholder="e.g. Yabatech"
                    value={formData.university}
                    onChange={handleInputChange}
                    required
                    className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department" className="text-white">Department</Label>
                  <Input
                    id="department"
                    placeholder="e.g. Computer Science"
                    value={formData.department}
                    onChange={handleInputChange}
                    required
                    className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                  />
                </div>
              </div>

              {/* Contact & Business */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-white">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className="text-white">WhatsApp Number (Numbers only)</Label>
                  <Input
                    id="whatsapp"
                    type="text"
                    inputMode="numeric"
                    placeholder="08012345678"
                    value={formData.whatsapp}
                    onChange={handleInputChange}
                    required
                    className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessType" className="text-white">Type of Business (Front)</Label>
                <Input
                  id="businessType"
                  placeholder="e.g. Graphic Design, Catering, Tech Startup..."
                  value={formData.businessType}
                  onChange={handleInputChange}
                  required
                  className="bg-gray-800/50 border-gray-700 text-white focus:border-pink-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <Label htmlFor="bio" className="text-white">Short Bio (Back of Card)</Label>
                  <span className={`text-[10px] uppercase font-bold ${formData.bio.trim().split(/\s+/).filter(Boolean).length >= 100 ? 'text-red-500' : 'text-gray-500'}`}>
                    {formData.bio.trim().split(/\s+/).filter(Boolean).length}/100 words
                  </span>
                </div>
                <Textarea
                  id="bio"
                  placeholder="Tell us about yourself and your business in 100 words or less..."
                  value={formData.bio}
                  onChange={handleInputChange}
                  required
                  className="bg-gray-800/50 border-gray-700 text-white min-h-[120px] focus:border-pink-500"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-pink-600 to-orange-600 hover:from-pink-700 hover:to-orange-700 text-lg py-6 font-bold shadow-lg shadow-pink-500/20"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </div>
                  ) : 'Create My Contestant Card'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Crop Modal */}
        <Dialog open={openCropModal} onOpenChange={setOpenCropModal}>
          <DialogContent className="bg-gray-900 border-gray-800 text-white sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Crop Your Profile Picture</DialogTitle>
              <DialogDescription>
                Drag and resize to choose the perfect crop for your profile.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center bg-black/20 p-4 rounded-lg">
              {imgSrc && (
                <ReactCrop
                  crop={crop}
                  onChange={(_, percentCrop) => setCrop(percentCrop)}
                  onComplete={(c) => setCompletedCrop(c)}
                  aspect={1}
                  circularCrop
                  className="max-h-[60vh]"
                >
                  <img
                    ref={imgRef}
                    alt="Crop area"
                    src={imgSrc}
                    onLoad={onImageLoad}
                    className="max-w-full"
                  />
                </ReactCrop>
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button variant="ghost" onClick={() => setOpenCropModal(false)} className="text-gray-400 hover:text-white hover:bg-gray-800">
                Cancel
              </Button>
              <Button onClick={handleCropComplete} className="bg-pink-600 hover:bg-pink-700 text-white">
                <CropIcon className="w-4 h-4 mr-2" />
                Save & Use Photo
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        <canvas ref={previewCanvasRef} style={{ display: 'none' }} />

      </motion.div>
    </div>
  );
}