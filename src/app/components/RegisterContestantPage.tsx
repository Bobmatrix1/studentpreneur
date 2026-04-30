import { useState, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from './ui/command';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';
import { cn } from './ui/utils';
import ReactCrop, { type Crop, type PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Upload, Camera, ImageIcon, Crop as CropIcon, ImagePlus, ArrowLeft, Zap, Rocket, CheckCircle2, Loader2, Trash2, Search, ChevronsUpDown, Check } from 'lucide-react';

const INSTITUTIONS = [
  "Abia State University", "Abubakar Tafawa Balewa University", "Achievers University", "Adamawa State University", "Adekunle Ajasin University", "Afe Babalola University", "African University of Science and Technology", "Ahmadu Bello University", "Ajayi Crowther University", "Akwa Ibom State University", "Al-Hikmah University", "Ambrose Alli University", "American University of Nigeria", "Babcock University", "Bayero University Kano", "Baze University", "Bells University of Technology", "Benson Idahosa University", "Benue State University", "Bowen University", "Caleb University", "Caritas University", "Chrisland University", "Covenant University", "Crawford University", "Delta State University", "Dennis Osadebay University", "Ebonyi State University", "Edo State University", "Ekiti State University", "Enugu State University of Science and Technology", "Federal University Gashua", "Federal University Dutse", "Federal University Dutsin-Ma", "Federal University Gusau", "Federal University Kashere", "Federal University Lafia", "Federal University Lokoja", "Federal University Otuoke", "Federal University Oye-Ekiti", "Federal University Wukari", "Federal University Birnin Kebbi", "Federal University of Agriculture Abeokuta", "Federal University of Technology Akure", "Federal University of Technology Minna", "Federal University of Technology Owerri", "Godfrey Okoye University", "Gombe State University", "Gregory University", "Ibrahim Badamasi Babangida University", "Ignatius Ajuru University of Education", "Imo State University", "Joseph Ayo Babalola University", "Kaduna State University", "Kano University of Science and Technology", "Kebbi State University of Science and Technology", "Kogi State University", "Ladoke Akintola University of Technology", "Lagos State University", "Landmark University", "Lead City University", "Madonna University", "McPherson University", "Michael Okpara University of Agriculture", "Modibbo Adama University", "Mountain Top University", "Nasarawa State University", "Niger Delta University", "Nile University of Nigeria", "Nnamdi Azikiwe University", "Nigerian Defence Academy", "Nigerian Army University", "Nigerian Maritime University", "Obafemi Awolowo University", "Olabisi Onabanjo University", "Oduduwa University", "Osun State University", "Pan-Atlantic University", "Plateau State University", "Redeemer’s University", "Rivers State University", "Sokoto State University", "Summit University", "Tai Solarin University of Education", "Taraba State University", "Umaru Musa Yar’adua University", "University of Abuja", "University of Benin", "University of Calabar", "University of Ibadan", "University of Ilorin", "University of Jos", "University of Lagos", "University of Maiduguri", "University of Nigeria Nsukka", "University of Port Harcourt", "University of Uyo", "Yobe State University", "Yusuf Maitama Sule University", "Zamfara State University", "Yaba College of Technology", "Federal Polytechnic Ilaro", "Federal Polytechnic Offa", "Federal Polytechnic Nekede", "Federal Polytechnic Oko", "Federal Polytechnic Bauchi", "Federal Polytechnic Bida", "Federal Polytechnic Nasarawa", "Kaduna Polytechnic", "Abia State Polytechnic", "Delta State Polytechnic", "Benue State Polytechnic", "Ramat Polytechnic", "Institute of Management and Technology Enugu", "Federal College of Education Zaria", "Federal College of Education Kano", "Federal College of Education Abeokuta", "Federal College of Education Okene", "Adeniran Ogunsanya College of Education", "College of Education Ikere", "College of Education Warri", "Nigerian Institute of Journalism", "Nigerian College of Aviation Technology", "School of Nursing Lagos", "School of Health Technology Minna"
];

const DEPARTMENTS = [
  "Accounting", "Actuarial Science", "Adult Education", "Aeronautical Engineering", "Agricultural Economics", "Agricultural Engineering", "Agricultural Extension", "Agriculture", "Anatomy", "Animal Science", "Applied Biology", "Applied Chemistry", "Applied Geophysics", "Applied Mathematics", "Applied Physics", "Architecture", "Art and Design", "Banking and Finance", "Biochemistry", "Biology", "Biomedical Engineering", "Biotechnology", "Botany", "Building Technology", "Business Administration", "Business Education", "Chemical Engineering", "Chemistry", "Civil Engineering", "Communication Studies", "Computer Engineering", "Computer Science", "Criminology", "Cyber Security", "Dentistry", "Drama and Theatre Arts", "Economics", "Education and Biology", "Education and Chemistry", "Education and English", "Education and Mathematics", "Education and Physics", "Electrical Engineering", "Electronic Engineering", "English Language", "Entrepreneurship", "Environmental Science", "Estate Management", "Fine Arts", "Fisheries", "Food Science and Technology", "Forestry", "Geography", "Geology", "Geophysics", "Guidance and Counselling", "Health Education", "History", "Home Economics", "Human Anatomy", "Human Kinetics", "Human Physiology", "Industrial Chemistry", "Industrial Design", "Industrial Mathematics", "Industrial Physics", "Information Technology", "Insurance", "International Relations", "Law", "Library and Information Science", "Linguistics", "Marine Engineering", "Marketing", "Mass Communication", "Mathematics", "Mechanical Engineering", "Medical Laboratory Science", "Medicine and Surgery", "Metallurgical Engineering", "Microbiology", "Nursing", "Nutrition and Dietetics", "Petroleum Engineering", "Pharmacy", "Philosophy", "Physical Education", "Physics", "Physiology", "Physiotherapy", "Political Science", "Public Administration", "Public Health", "Quantity Surveying", "Radiography", "Religious Studies", "Sociology", "Soil Science", "Software Engineering", "Statistics", "Surveying and Geoinformatics", "Theatre Arts", "Theology", "Urban and Regional Planning", "Veterinary Medicine", "Zoology"
];

interface RegisterContestantPageProps {
  user: any;
  onBack?: () => void;
  isEmbed?: boolean;
}

function centerAspectCrop(mediaWidth: number, mediaHeight: number, aspect: number) {
  return centerCrop(
    makeAspectCrop({ unit: '%', width: 90 }, aspect, mediaWidth, mediaHeight),
    mediaWidth,
    mediaHeight,
  )
}

export default function RegisterContestantPage({ user, onBack, isEmbed }: RegisterContestantPageProps) {
  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, boolean>>({});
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

  const [openUniv, setOpenUniv] = useState(false);
  const [openDept, setOpenDept] = useState(false);
  const univRef = useRef<HTMLDivElement>(null);
  const deptRef = useRef<HTMLDivElement>(null);
  
  const imgRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (univRef.current && !univRef.current.contains(event.target as Node)) setOpenUniv(false);
        if (deptRef.current && !deptRef.current.contains(event.target as Node)) setOpenDept(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredInstitutions = useMemo(() => {
    if (!formData.university) return INSTITUTIONS;
    return INSTITUTIONS.filter(i => i.toLowerCase().includes(formData.university.toLowerCase()));
  }, [formData.university]);

  const filteredDepartments = useMemo(() => {
    if (!formData.department) return DEPARTMENTS;
    return DEPARTMENTS.filter(d => d.toLowerCase().includes(formData.department.toLowerCase()));
  }, [formData.department]);

  const handleGoBack = async () => {
    if (onBack) {
      onBack();
    } else {
      try {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, { role: null });
      } catch (error) {
        toast.error("Error navigating back");
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    if (id === 'whatsapp') { 
        const val = value.replace(/[^0-9]/g, '');
        setFormData(prev => ({ ...prev, whatsapp: val })); 
        if (validationErrors.whatsapp) setValidationErrors(v => ({...v, whatsapp: false}));
        return;
    }
    if (id === 'bio') {
      const words = value.trim().split(/\s+/).filter(Boolean);
      if (words.length > 100) return;
    }
    setFormData(prev => ({ ...prev, [id]: value }));
    if (validationErrors[id]) setValidationErrors(v => ({...v, [id]: false}));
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

  const handleRemoveImage = () => {
    setPreviewUrl('');
    setCroppedImageBlob(null);
    setImgSrc('');
    setCompletedCrop(undefined);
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
      ctx.drawImage(image, crop.x * scaleX, crop.y * scaleY, crop.width * scaleX, crop.height * scaleY, 0, 0, crop.width, crop.height);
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
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: data });
    if (!response.ok) throw new Error('Failed to upload image');
    const result = await response.json();
    return result.secure_url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, boolean> = {};
    let firstMissingField = '';

    if (!croppedImageBlob) { toast.error("Profile photo required", { description: "Please upload and crop your picture." }); return; }
    if (!formData.fullName) { errors.fullName = true; if(!firstMissingField) firstMissingField = 'Full Name'; }
    if (!formData.nickname) { errors.nickname = true; if(!firstMissingField) firstMissingField = 'Brand Name'; }
    if (!formData.university) { errors.university = true; if(!firstMissingField) firstMissingField = 'University'; }
    if (!formData.department) { errors.department = true; if(!firstMissingField) firstMissingField = 'Department'; }
    if (!formData.businessType) { errors.businessType = true; if(!firstMissingField) firstMissingField = 'Business Type'; }
    if (!formData.whatsapp) { errors.whatsapp = true; if(!firstMissingField) firstMissingField = 'WhatsApp'; }
    if (!formData.bio) { errors.bio = true; if(!firstMissingField) firstMissingField = 'Bio'; }

    if (firstMissingField) {
        setValidationErrors(errors);
        toast.error("Fields missing", { description: `Please complete the ${firstMissingField.toLowerCase()} field.` });
        return;
    }

    setLoading(true);
    try {
      const profileUrl = await uploadToCloudinary(croppedImageBlob);
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        role: 'contestant',
        ...formData,
        name: formData.fullName,
        name_lowercase: formData.fullName.toLowerCase(),
        nickname_lowercase: formData.nickname.toLowerCase(),
        profileUrl,
        votes: 0,
        profileViews: 0,
        updatedAt: new Date().toISOString()
      });
      toast.success("Registration complete! Welcome to the Arena.");
    } catch (error) {
      console.error("Error registering contestant:", error);
      toast.error("Failed to register");
      setLoading(false);
    }
  };

  return (
    <div className={cn(
        "w-full flex items-center justify-center p-4 py-12 relative overflow-hidden",
        isEmbed ? "" : "min-h-screen bg-black"
    )}>
      {/* Background Decor */}
      {!isEmbed && (
          <>
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none" />
            <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-pink-600/10 blur-[120px] rounded-full" />
            <div className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[60%] bg-blue-600/10 blur-[120px] rounded-full" />
          </>
      )}

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl z-10"
      >
        <Card className="bg-zinc-950 border-white/5 shadow-2xl relative rounded-[3rem]">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-pink-600 to-orange-600 rounded-t-[3rem]" />
          
          <CardHeader className="text-center pt-12 relative">
            <button 
              onClick={handleGoBack}
              className="absolute left-8 top-12 flex items-center gap-2 text-zinc-500 hover:text-white transition-all group font-black uppercase text-[10px] tracking-widest"
            >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back
            </button>

            <div className="mx-auto w-16 h-16 rounded-2xl bg-pink-600/10 flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center shadow-2xl p-2.5 mb-2 overflow-hidden">
              <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
            </div>
            </div>
            
            <CardTitle className="text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white leading-tight">
                Creator <span className="bg-gradient-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent">Identity</span>
            </CardTitle>
            <CardDescription className="text-zinc-500 font-bold uppercase text-[10px] tracking-[0.3em] mt-2">
                Setup your official contestant card
            </CardDescription>
          </CardHeader>

          <CardContent className="px-8 pb-12">
            <form onSubmit={handleSubmit} className="space-y-10" noValidate>
              
              {/* Profile Image Upload */}
              <div className="flex flex-col items-center gap-6">
                <div className="relative group">
                    <div 
                    className={cn(
                        "relative w-32 h-32 md:w-40 md:h-40 rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden bg-zinc-900/50 cursor-pointer transition-all duration-500 shadow-2xl",
                        previewUrl ? "border-pink-500/50" : "border-zinc-800 hover:border-pink-500/50"
                    )}
                    onClick={() => document.getElementById('profile-upload')?.click()}
                    >
                    {previewUrl ? (
                        <>
                        <img src={previewUrl} alt="Profile Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-sm">
                            <Camera className="w-8 h-8 text-white" />
                        </div>
                        </>
                    ) : (
                        <div className="text-center text-zinc-600 group-hover:text-pink-500 transition-colors">
                        <div className="bg-white/5 p-4 rounded-full mb-2 inline-block group-hover:bg-pink-600/10 transition-colors">
                            <ImagePlus className="w-8 h-8" />
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-widest">Add Photo</p>
                        </div>
                    )}
                    <input id="profile-upload" type="file" accept="image/*" className="hidden" onChange={onSelectFile} />
                    </div>
                    {previewUrl && (
                        <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleRemoveImage(); }}
                            className="absolute -top-1 -right-1 p-2 bg-red-600 hover:bg-red-500 text-white rounded-full shadow-lg transition-all active:scale-90 z-20"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
                
                <div className="max-w-xs text-center space-y-2">
                    <div className="flex items-center justify-center gap-2 text-[9px] font-black uppercase tracking-widest text-zinc-600 bg-white/5 px-4 py-1.5 rounded-full border border-white/5">
                    <Zap className="w-3 h-3 text-pink-500 fill-current" />
                    <span>Photo Setup & Cropping</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase leading-relaxed tracking-wider">
                        Click the circle to upload. You will then be prompted to crop your image for your official Arena card.
                    </p>
                </div>
              </div>

              {/* Form Grid */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-zinc-500">Full Legal Name</Label>{validationErrors.fullName && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                        <Input id="fullName" placeholder="Enter Full Name" value={formData.fullName} onChange={handleInputChange} className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all", validationErrors.fullName && "border-pink-500/50 bg-pink-500/5 animate-shake")} />
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-zinc-500">Brand/Nickname</Label>{validationErrors.nickname && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                        <Input id="nickname" placeholder="e.g. Future CEO" value={formData.nickname} onChange={handleInputChange} className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all", validationErrors.nickname && "border-pink-500/50 bg-pink-500/5 animate-shake")} />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* University Searchable Select */}
                    <div className="space-y-2 relative" ref={univRef}>
                        <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-zinc-500">University</Label>{validationErrors.university && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                        <div className="relative">
                            <Input 
                                placeholder="Type to search..." 
                                value={formData.university} 
                                onChange={(e) => {
                                    setFormData({...formData, university: e.target.value});
                                    if (validationErrors.university) setValidationErrors({...validationErrors, university: false});
                                    setOpenUniv(true);
                                }}
                                onFocus={() => setOpenUniv(true)}
                                className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all pr-10", validationErrors.university && "border-pink-500/50 bg-pink-500/5 animate-shake")} 
                            />
                            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                        </div>
                        <AnimatePresence>
                            {openUniv && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute z-[100] left-0 right-0 top-full mt-2 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl max-h-48 overflow-hidden flex flex-col">
                                    <Command className="bg-transparent text-white border-none">
                                        <CommandList className="no-scrollbar">
                                            <CommandGroup>
                                                {filteredInstitutions.map((inst) => (
                                                    <CommandItem key={inst} onSelect={() => { setFormData({...formData, university: inst}); setOpenUniv(false); }} className="data-[selected=true]:!bg-pink-600 data-[selected=true]:!text-white transition-colors cursor-pointer py-3 px-6 text-xs font-bold uppercase text-white">
                                                        <Check className={cn("mr-2 h-4 w-4", formData.university === inst ? "opacity-100" : "opacity-0")} /> {inst}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Department Searchable Select */}
                    <div className="space-y-2 relative" ref={deptRef}>
                        <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-zinc-500">Department</Label>{validationErrors.department && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                        <div className="relative">
                            <Input 
                                placeholder="Type Course..." 
                                value={formData.department} 
                                onChange={(e) => {
                                    setFormData({...formData, department: e.target.value});
                                    if (validationErrors.department) setValidationErrors({...validationErrors, department: false});
                                    setOpenDept(true);
                                }}
                                onFocus={() => setOpenDept(true)}
                                className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all pr-10", validationErrors.department && "border-pink-500/50 bg-pink-500/5 animate-shake")} 
                            />
                            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                        </div>
                        <AnimatePresence>
                            {openDept && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute z-[100] left-0 right-0 top-full mt-2 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl max-h-48 overflow-hidden flex flex-col">
                                    <Command className="bg-transparent text-white border-none">
                                        <CommandList className="no-scrollbar">
                                            <CommandGroup>
                                                {filteredDepartments.map((dept) => (
                                                    <CommandItem key={dept} onSelect={() => { setFormData({...formData, department: dept}); setOpenDept(false); }} className="data-[selected=true]:!bg-pink-600 data-[selected=true]:!text-white transition-colors cursor-pointer py-3 px-6 text-xs font-bold uppercase text-white">
                                                        <Check className={cn("mr-2 h-4 w-4", formData.department === dept ? "opacity-100" : "opacity-0")} /> {dept}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-zinc-700 ml-1">Official E-Mail</Label>
                        <Input id="email" type="email" readOnly value={formData.email} className="bg-zinc-900/50 border-white/5 h-12 rounded-xl text-zinc-600 font-bold italic" />
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-zinc-500">WhatsApp Phone</Label>{validationErrors.whatsapp && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                        <Input id="whatsapp" type="tel" inputMode="numeric" placeholder="080xxxxxxxx" value={formData.whatsapp} onChange={handleInputChange} className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-mono font-bold transition-all", validationErrors.whatsapp && "border-pink-500/50 bg-pink-500/5 animate-shake")} />
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-zinc-500">Business Category</Label>{validationErrors.businessType && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                    <Input id="businessType" placeholder="e.g. Tech Startup, Fashion, Creative Arts" value={formData.businessType} onChange={handleInputChange} className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all", validationErrors.businessType && "border-pink-500/50 bg-pink-500/5 animate-shake")} />
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between items-end mb-1 px-1">
                        <Label className="text-[10px] font-black uppercase text-zinc-500">Professional Bio</Label>
                        <span className={cn("text-[9px] font-black uppercase tracking-widest", formData.bio.trim().split(/\s+/).filter(Boolean).length >= 100 ? 'text-pink-500' : 'text-zinc-600')}>
                            {formData.bio.trim().split(/\s+/).filter(Boolean).length}/100 Words
                        </span>
                    </div>
                    <Textarea id="bio" placeholder="Tell the arena about your business and vision..." value={formData.bio} onChange={handleInputChange} className={cn("bg-black/40 border-white/10 text-white min-h-[120px] rounded-2xl font-medium transition-all resize-none leading-relaxed", validationErrors.bio && "border-pink-500/50 bg-pink-500/5 animate-shake")} />
                </div>

                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full h-16 bg-pink-600 hover:bg-pink-500 text-white font-black uppercase italic tracking-[0.2em] text-sm rounded-[1.5rem] shadow-2xl shadow-pink-600/30 transition-all active:scale-95"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Enter the Arena'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Crop Modal */}
        <Dialog open={openCropModal} onOpenChange={setOpenCropModal}>
          <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[2.5rem] p-8 max-w-xl">
            <DialogHeader className="mb-6 text-center">
              <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-white">Optimize Portrait</DialogTitle>
              <DialogDescription className="text-zinc-500 text-xs font-bold uppercase">Perfect square crop for contestant card</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center bg-black/40 p-4 rounded-[2rem] border border-white/5 overflow-hidden">
              {imgSrc && (
                <ReactCrop crop={crop} onChange={(_, percentCrop) => setCrop(percentCrop)} onComplete={(c) => setCompletedCrop(c)} aspect={1} circularCrop className="max-h-[50vh]">
                  <img ref={imgRef} alt="Crop area" src={imgSrc} onLoad={onImageLoad} className="max-w-full rounded-lg" />
                </ReactCrop>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 mt-8">
              <Button variant="ghost" onClick={() => { setOpenCropModal(false); setImgSrc(''); }} className="h-12 border border-white/5 text-zinc-500 hover:text-white font-black uppercase rounded-xl">Cancel</Button>
              <Button onClick={handleCropComplete} className="h-12 bg-white text-black hover:bg-zinc-200 font-black uppercase rounded-xl">
                <CropIcon className="w-4 h-4 mr-2" /> Use Photo
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        <canvas ref={previewCanvasRef} style={{ display: 'none' }} />
      </motion.div>
    </div>
  );
}
