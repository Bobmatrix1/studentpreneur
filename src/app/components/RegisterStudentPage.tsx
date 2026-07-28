import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, collection, serverTimestamp, getDoc, updateDoc, increment, addDoc } from 'firebase/firestore';
import { auth, db } from '../../utils/firebase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from './ui/command';
import { toast } from 'sonner';
import { Loader2, ArrowRight, Sparkles, Eye, EyeOff, ChevronLeft, Check, ChevronsUpDown, Search, GraduationCap, Briefcase, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './ui/utils';

const INSTITUTIONS = [
  "Abia State University", "Abubakar Tafawa Balewa University", "Achievers University", "Adamawa State University", "Adekunle Ajasin University", "Afe Babalola University", "African University of Science and Technology", "Ahmadu Bello University", "Ajayi Crowther University", "Akwa Ibom State University", "Al-Hikmah University", "Ambrose Alli University", "American University of Nigeria", "Babcock University", "Bayero University Kano", "Baze University", "Bells University of Technology", "Benson Idahosa University", "Benue State University", "Bowen University", "Caleb University", "Caritas University", "Chrisland University", "Covenant University", "Crawford University", "Delta State University", "Dennis Osadebay University", "Ebonyi State University", "Edo State University", "Ekiti State University", "Enugu State University of Science and Technology", "Federal University Gashua", "Federal University Dutse", "Federal University Dutsin-Ma", "Federal University Gusau", "Federal University Kashere", "Federal University Lafia", "Federal University Lokoja", "Federal University Otuoke", "Federal University Oye-Ekiti", "Federal University Wukari", "Federal University Birnin Kebbi", "Federal University of Agriculture Abeokuta", "Federal University of Technology Akure", "Federal University of Technology Minna", "Federal University of Technology Owerri", "Godfrey Okoye University", "Gombe State University", "Gregory University", "Ibrahim Badamasi Babangida University", "Ignatius Ajuru University of Education", "Imo State University", "Joseph Ayo Babalola University", "Kaduna State University", "Kano University of Science and Technology", "Kebbi State University of Science and Technology", "Kogi State University", "Ladoke Akintola University of Technology", "Lagos State University", "Landmark University", "Lead City University", "Madonna University", "McPherson University", "Michael Okpara University of Agriculture", "Modibbo Adama University", "Mountain Top University", "Nasarawa State University", "Niger Delta University", "Nile University of Nigeria", "Nnamdi Azikiwe University", "Nigerian Defence Academy", "Nigerian Army University", "Nigerian Maritime University", "Obafemi Awolowo University", "Olabisi Onabanjo University", "Oduduwa University", "Osun State University", "Pan-Atlantic University", "Plateau State University", "Redeemer’s University", "Rivers State University", "Sokoto State University", "Summit University", "Tai Solarin University of Education", "Taraba State University", "Umaru Musa Yar’adua University", "University of Abuja", "University of Benin", "University of Calabar", "University of Ibadan", "University of Ilorin", "University of Jos", "University of Lagos", "University of Maiduguri", "University of Nigeria Nsukka", "University of Port Harcourt", "University of Uyo", "Yobe State University", "Yusuf Maitama Sule University", "Zamfara State University", "Yaba College of Technology", "Federal Polytechnic Ilaro", "Federal Polytechnic Offa", "Federal Polytechnic Nekede", "Federal Polytechnic Oko", "Federal Polytechnic Bauchi", "Federal Polytechnic Bida", "Federal Polytechnic Nasarawa", "Kaduna Polytechnic", "Abia State Polytechnic", "Delta State Polytechnic", "Benue State Polytechnic", "Ramat Polytechnic", "Institute of Management and Technology Enugu", "Federal College of Education Zaria", "Federal College of Education Kano", "Federal College of Education Abeokuta", "Federal College of Education Okene", "Adeniran Ogunsanya College of Education", "College of Education Ikere", "College of Education Warri", "Nigerian Institute of Journalism", "Nigerian College of Aviation Technology", "School of Nursing Lagos", "School of Health Technology Minna"
];

const DEPARTMENTS = [
  "Accounting", "Actuarial Science", "Adult Education", "Aeronautical Engineering", "Agricultural Economics", "Agricultural Engineering", "Agricultural Extension", "Agriculture", "Anatomy", "Animal Science", "Applied Biology", "Applied Chemistry", "Applied Geophysics", "Applied Mathematics", "Applied Physics", "Architecture", "Art and Design", "Banking and Finance", "Biochemistry", "Biology", "Biomedical Engineering", "Biotechnology", "Botany", "Building Technology", "Business Administration", "Business Education", "Chemical Engineering", "Chemistry", "Civil Engineering", "Communication Studies", "Computer Engineering", "Computer Science", "Criminology", "Cyber Security", "Dentistry", "Drama and Theatre Arts", "Economics", "Education and Biology", "Education and Chemistry", "Education and English", "Education and Mathematics", "Education and Physics", "Electrical Engineering", "Electronic Engineering", "English Language", "Entrepreneurship", "Environmental Science", "Estate Management", "Fine Arts", "Fisheries", "Food Science and Technology", "Forestry", "Geography", "Geology", "Geophysics", "Guidance and Counselling", "Health Education", "History", "Home Economics", "Human Anatomy", "Human Kinetics", "Human Physiology", "Industrial Chemistry", "Industrial Design", "Industrial Mathematics", "Industrial Physics", "Information Technology", "Insurance", "International Relations", "Law", "Library and Information Science", "Linguistics", "Marine Engineering", "Marketing", "Mass Communication", "Mathematics", "Mechanical Engineering", "Medical Laboratory Science", "Medicine and Surgery", "Metallurgical Engineering", "Microbiology", "Nursing", "Nutrition and Dietetics", "Petroleum Engineering", "Pharmacy", "Philosophy", "Physical Education", "Physics", "Physiology", "Physiotherapy", "Political Science", "Public Administration", "Public Health", "Quantity Surveying", "Radiography", "Religious Studies", "Sociology", "Soil Science", "Software Engineering", "Statistics", "Surveying and Geoinformatics", "Theatre Arts", "Theology", "Urban and Regional Planning", "Veterinary Medicine", "Zoology"
];

const LEVELS = [
  "100 Level", "200 Level", "300 Level", "400 Level", "500 Level", "600 Level", "Diploma", "ND1", "ND2", "ND3", "NCE 1", "NCE 2", "NCE 3", "PGD", "PhD", "Pre-Degree", "HND 1", "HND 2", "HND 3", "Masters"
];

export default function RegisterStudentPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [isStudent, setIsStudent] = useState<boolean>(true);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [validationErrors, setValidationErrors] = useState<Record<string, boolean>>({});
    
    const [openInst, setOpenInst] = useState(false);
    const [openDept, setOpenDept] = useState(false);
    const [openLevel, setOpenLevel] = useState(false);

    const instRef = useRef<HTMLDivElement>(null);
    const deptRef = useRef<HTMLDivElement>(null);
    const levelRef = useRef<HTMLDivElement>(null);

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
        institution: '',
        department: '',
        level: '',
        natureOfWork: ''
    });

    // Handle click outside to close dropdowns
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (instRef.current && !instRef.current.contains(event.target as Node)) setOpenInst(false);
            if (deptRef.current && !deptRef.current.contains(event.target as Node)) setOpenDept(false);
            if (levelRef.current && !levelRef.current.contains(event.target as Node)) setOpenLevel(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Reset scroll to top when step changes
    useEffect(() => {
        const resetScroll = () => {
            const container = document.getElementById('register-container');
            if (container) container.scrollTo({ top: 0, behavior: 'instant' });
            window.scrollTo({ top: 0, behavior: 'instant' });
        };
        resetScroll();
        const timer = setTimeout(resetScroll, 10);
        return () => clearTimeout(timer);
    }, [step]);

    const filteredInstitutions = useMemo(() => {
        if (!formData.institution) return INSTITUTIONS;
        return INSTITUTIONS.filter(i => i.toLowerCase().includes(formData.institution.toLowerCase()));
    }, [formData.institution]);

    const filteredDepartments = useMemo(() => {
        if (!formData.department) return DEPARTMENTS;
        return DEPARTMENTS.filter(d => d.toLowerCase().includes(formData.department.toLowerCase()));
    }, [formData.department]);

    const filteredLevels = useMemo(() => {
        if (!formData.level) return LEVELS;
        return LEVELS.filter(l => l.toLowerCase().includes(formData.level.toLowerCase()));
    }, [formData.level]);

    const handleNext = () => {
        const errors: Record<string, boolean> = {};
        let firstMissingField = '';

        if (!formData.firstName) { errors.firstName = true; if(!firstMissingField) firstMissingField = 'First Name'; }
        if (!formData.lastName) { errors.lastName = true; if(!firstMissingField) firstMissingField = 'Last Name'; }
        if (!formData.email) { errors.email = true; if(!firstMissingField) firstMissingField = 'Email Address'; }
        if (!formData.phone) { errors.phone = true; if(!firstMissingField) firstMissingField = 'Phone Number'; }
        if (!formData.password) { errors.password = true; if(!firstMissingField) firstMissingField = 'Password'; }
        if (!formData.confirmPassword) { errors.confirmPassword = true; if(!firstMissingField) firstMissingField = 'Confirm Password'; }

        if (firstMissingField) {
            setValidationErrors(errors);
            toast.error("Fields missing", { description: `Please enter a ${firstMissingField.toLowerCase()} to proceed.` });
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            setValidationErrors({ email: true });
            toast.error("Invalid Email", { description: "Please enter a valid email address." });
            return;
        }

        if (formData.password.length < 6) {
            setValidationErrors({ password: true });
            toast.error("Security Weakness", { description: "Password must be at least 6 characters long." });
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setValidationErrors({password: true, confirmPassword: true});
            toast.error("Password mismatch", { description: "Your passwords do not match." });
            return;
        }
        setStep(2);
        setValidationErrors({});
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        const errors: Record<string, boolean> = {};
        let firstMissingField = '';

        if (isStudent) {
            if (!formData.institution) { errors.institution = true; if(!firstMissingField) firstMissingField = 'Institution'; }
            if (!formData.department) { errors.department = true; if(!firstMissingField) firstMissingField = 'Department'; }
            if (!formData.level) { errors.level = true; if(!firstMissingField) firstMissingField = 'Academic Level'; }
        } else {
            if (!formData.natureOfWork) { errors.natureOfWork = true; if(!firstMissingField) firstMissingField = 'Work/Occupation Type'; }
        }

        if (firstMissingField) {
            setValidationErrors(errors);
            toast.error("Info missing", { description: `Please select or enter your ${firstMissingField.toLowerCase()}.` });
            return;
        }

        setLoading(true);
        const fullName = `${formData.firstName} ${formData.lastName}`;
        try {
            const { user } = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
            await updateProfile(user, { displayName: fullName });

            const userRef = doc(db, "users", user.uid);
            await setDoc(userRef, {
                uid: user.uid,
                name: fullName,
                name_lowercase: fullName.toLowerCase(),
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                phone: formData.phone,
                isStudent: isStudent,
                institution: isStudent ? formData.institution : 'Non-Student',
                department: isStudent ? formData.department : 'Non-Student',
                level: isStudent ? formData.level : 'Non-Student',
                natureOfWork: formData.natureOfWork || (isStudent ? 'Student Entrepreneur' : 'Professional'),
                role: isStudent ? 'student' : 'normal',
                userType: isStudent ? 'student' : 'normal',
                isVerified: false,
                spTokens: 100,
                votesCast: 0,
                createdAt: new Date().toISOString()
            });

            const welcomeTxRef = doc(collection(db, `wallets/${user.uid}/transactions`));
            await setDoc(welcomeTxRef, {
                userId: user.uid,
                type: 'reward',
                amount: 0,
                prize: { label: 'Welcome Bonus', value: 100 },
                status: 'Completed',
                timestamp: serverTimestamp()
            });

            const referralCode = localStorage.getItem('referralCode');
            if (referralCode && referralCode !== user.uid) {
                const referrerRef = doc(db, "users", referralCode);
                const referrerSnap = await getDoc(referrerRef);
                if (referrerSnap.exists()) {
                    await updateDoc(referrerRef, {
                        spTokens: increment(50),
                        totalReferrals: increment(1),
                        referralCountWeekly: increment(1)
                    });
                    const refTxRef = doc(collection(db, `wallets/${referralCode}/transactions`));
                    await setDoc(refTxRef, {
                        userId: referralCode,
                        type: 'reward',
                        amount: 0,
                        prize: { label: `Referral Bonus: ${fullName}`, value: 50 },
                        status: 'Completed',
                        timestamp: serverTimestamp()
                    });
                    await addDoc(collection(db, "notifications"), {
                        userId: referralCode,
                        type: 'referral_bonus',
                        title: 'Referral Bonus! 🎁',
                        message: `You earned 50 SP for inviting ${fullName} to StudentPreneur.`,
                        timestamp: new Date().toISOString(),
                        read: false
                    });
                    localStorage.removeItem('referralCode');
                }
            }

            // Explicitly wait for Firestore confirmation
            const finalCheck = await getDoc(userRef);
            if (finalCheck.exists()) {
                toast.success("Welcome to StudentPreneur! +100 SP Welcome Bonus Added.");
                const target = localStorage.getItem('redirectAfterLogin') || '/app/feed';
                localStorage.removeItem('redirectAfterLogin');
                navigate(target);
            } else {
                throw new Error("Profile creation delay. Please refresh in a moment.");
            }
        } catch (error: any) {
            console.error("Registration Error:", error);
            if (error.code === 'auth/email-already-in-use') {
                toast.error("Email already in use", {
                    description: "This email is already registered. Please login or use a different email."
                });
            } else if (error.code === 'permission-denied' || error.message.includes('permissions')) {
                toast.error("Account Created!", {
                    description: "Your account is ready, but we're finalizing your profile. Please try logging in."
                });
            } else if (error.code === 'auth/invalid-email') {
                toast.error("Invalid Email", { description: "The email address is badly formatted." });
            } else if (error.code === 'auth/weak-password') {
                toast.error("Weak Password", { description: "The password must be 6 characters long or more." });
            } else {
                toast.error(error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleBackArrow = () => {
        if (step === 2) {
            setStep(1);
            setValidationErrors({});
        } else {
            navigate('/');
        }
    };

    return (
        <div id="register-container" className="min-h-screen bg-black flex items-center justify-center p-4 pb-80 relative overflow-y-auto no-scrollbar text-white">
            <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; }` }} />
            <div className="absolute inset-0 bg-gradient-to-tr from-pink-900/20 via-black to-blue-900/20 pointer-events-none" />
            
            <div onClick={handleBackArrow} className="fixed top-8 left-8 z-50 flex items-center gap-2 text-gray-500 hover:text-white transition-all group font-black uppercase text-[10px] tracking-widest cursor-pointer">
                <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/20 transition-all shadow-2xl">
                    <ChevronLeft className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
                </div>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">{step === 2 ? 'Back to Identity' : 'Back to Home'}</span>
            </div>

            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-lg z-10 my-8"
            >
                <Card className="bg-zinc-950 border-white/5 shadow-2xl relative rounded-[2.5rem]">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-pink-600 to-purple-600 rounded-t-[2.5rem]" />
                    
                    <CardHeader className="text-center space-y-2 pt-8">
                        <div className="mx-auto w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center shadow-2xl p-2.5 mb-2 overflow-hidden">
                            <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
                        </div>
                        <CardTitle className="text-3xl font-black italic uppercase tracking-tight text-white">
                            Join <span className="bg-gradient-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent">StudentPreneur</span>
                        </CardTitle>
                        <CardDescription className="text-gray-500 font-bold uppercase text-[10px] tracking-widest">Step {step} of 2: {step === 1 ? 'Profile Identity' : 'Academic Verification'}</CardDescription>
                    </CardHeader>

                    <CardContent className="pb-8 px-8">
                        <form onSubmit={handleRegister} className="space-y-6" noValidate>
                            <AnimatePresence mode="wait">
                                {step === 1 ? (
                                    <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-gray-500">First Name</Label>{validationErrors.firstName && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                                                <Input required placeholder="John" className={cn("bg-black/40 border-white/10 h-12 rounded-xl focus:border-pink-500/50 text-white font-bold transition-all", validationErrors.firstName && "border-pink-500/50 bg-pink-500/5 animate-shake")} value={formData.firstName} onChange={e => { setFormData({...formData, firstName: e.target.value}); if (validationErrors.firstName) setValidationErrors({...validationErrors, firstName: false}); }} />
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-gray-500">Last Name</Label>{validationErrors.lastName && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                                                <Input required placeholder="Doe" className={cn("bg-black/40 border-white/10 h-12 rounded-xl focus:border-pink-500/50 text-white font-bold transition-all", validationErrors.lastName && "border-pink-500/50 bg-pink-500/5 animate-shake")} value={formData.lastName} onChange={e => { setFormData({...formData, lastName: e.target.value}); if (validationErrors.lastName) setValidationErrors({...validationErrors, lastName: false}); }} />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-gray-500">Email Address</Label>{validationErrors.email && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                                            <Input type="email" required placeholder="john@gmail.com" className={cn("bg-black/40 border-white/10 h-12 rounded-xl focus:border-pink-500/50 text-white font-bold transition-all", validationErrors.email && "border-pink-500/50 bg-pink-500/5 animate-shake")} value={formData.email} onChange={e => { setFormData({...formData, email: e.target.value}); if (validationErrors.email) setValidationErrors({...validationErrors, email: false}); }} />
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-gray-500">Mobile Phone</Label>{validationErrors.phone && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                                            <Input required type="tel" inputMode="numeric" pattern="[0-9]*" placeholder="08012345678" className={cn("bg-black/40 border-white/10 h-12 rounded-xl focus:border-pink-500/50 text-white font-mono font-bold transition-all", validationErrors.phone && "border-pink-500/50 bg-pink-500/5 animate-shake")} value={formData.phone} onChange={e => { const val = e.target.value.replace(/[^0-9]/g, ''); setFormData({...formData, phone: val}); if (validationErrors.phone) setValidationErrors({...validationErrors, phone: false}); }} />
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-gray-500">Secure Password</Label>{validationErrors.password && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                                            <div className="relative">
                                                <Input type={showPassword ? "text" : "password"} required placeholder="••••••••" className={cn("bg-black/40 border-white/10 h-12 rounded-xl focus:border-pink-500/50 text-white pr-12 transition-all", validationErrors.password && "border-pink-500/50 bg-pink-500/5 animate-shake")} value={formData.password} onChange={e => { setFormData({...formData, password: e.target.value}); if (validationErrors.password) setValidationErrors({...validationErrors, password: false}); }} />
                                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">{showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}</button>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center ml-1"><Label className="text-[10px] font-black uppercase text-gray-500">Confirm Password</Label>{validationErrors.confirmPassword && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}</div>
                                            <div className="relative">
                                                <Input type={showConfirmPassword ? "text" : "password"} required placeholder="••••••••" className={cn("bg-black/40 border-white/10 h-12 rounded-xl focus:border-pink-500/50 text-white pr-12 transition-all", validationErrors.confirmPassword && "border-pink-500/50 bg-pink-500/5 animate-shake")} value={formData.confirmPassword} onChange={e => { setFormData({...formData, confirmPassword: e.target.value}); if (validationErrors.confirmPassword) setValidationErrors({...validationErrors, confirmPassword: false}); }} />
                                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">{showConfirmPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}</button>
                                            </div>
                                        </div>
                                        <Button type="button" onClick={handleNext} className="w-full h-14 bg-white text-black hover:bg-pink-600 hover:text-white transition-all font-black uppercase tracking-widest rounded-2xl group border-none">Next Step <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" /></Button>
                                    </motion.div>
                                ) : (
                                    <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                                        
                                        {/* Student Status Toggle */}
                                        <div className="bg-white/5 border border-white/10 rounded-2xl p-3 space-y-2">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Account Category</Label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsStudent(true);
                                                        setValidationErrors({});
                                                    }}
                                                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                        isStudent
                                                            ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/30'
                                                            : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
                                                    }`}
                                                >
                                                    <GraduationCap className="w-4 h-4" />
                                                    <span>I am a Student</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsStudent(false);
                                                        setValidationErrors({});
                                                    }}
                                                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                        !isStudent
                                                            ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/30'
                                                            : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
                                                    }`}
                                                >
                                                    <Briefcase className="w-4 h-4" />
                                                    <span>Not a Student</span>
                                                </button>
                                            </div>
                                        </div>

                                        {isStudent ? (
                                            <>
                                                {/* 1. Institution Field */}
                                                <div className="space-y-2 relative" ref={instRef}>
                                                    <div className="flex justify-between items-center ml-1">
                                                        <Label className="text-[10px] font-black uppercase text-gray-500">Academic Institution</Label>
                                                        {validationErrors.institution && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}
                                                    </div>
                                                    <div className="relative">
                                                        <Input 
                                                            placeholder="Type or select institution..."
                                                            value={formData.institution}
                                                            onChange={(e) => {
                                                                setFormData({...formData, institution: e.target.value});
                                                                if (validationErrors.institution) setValidationErrors({...validationErrors, institution: false});
                                                                setOpenInst(true);
                                                            }}
                                                            onFocus={() => setOpenInst(true)}
                                                            className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all px-4 pr-10", validationErrors.institution && "border-pink-500/50 bg-pink-500/5 animate-shake")}
                                                        />
                                                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                                                    </div>

                                                    <AnimatePresence>
                                                        {openInst && (
                                                            <motion.div 
                                                                initial={{ opacity: 0, y: 10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: 10 }}
                                                                className="absolute z-[100] left-0 right-0 top-full mt-2 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl max-h-[280px] overflow-hidden flex flex-col"
                                                            >
                                                                <Command className="bg-transparent text-white border-none">
                                                                    <CommandList className="no-scrollbar max-h-[280px]">
                                                                        <CommandGroup className="text-white">
                                                                            {filteredInstitutions.map((inst) => (
                                                                                <CommandItem
                                                                                    key={inst}
                                                                                    value={inst}
                                                                                    onSelect={() => {
                                                                                        setFormData({...formData, institution: inst});
                                                                                        setOpenInst(false);
                                                                                    }}
                                                                                    className="data-[selected=true]:!bg-pink-600 data-[selected=true]:!text-white hover:!bg-pink-600 hover:!text-white transition-colors cursor-pointer py-3 px-6"
                                                                                >
                                                                                    <Check className={cn("mr-2 h-4 w-4", formData.institution === inst ? "opacity-100" : "opacity-0")} />
                                                                                    {inst}
                                                                                </CommandItem>
                                                                            ))}
                                                                        </CommandGroup>
                                                                        {filteredInstitutions.length === 0 && (
                                                                            <div className="py-6 text-center text-xs text-gray-500 italic">Press enter to use "{formData.institution}"</div>
                                                                        )}
                                                                    </CommandList>
                                                                </Command>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    {/* 2. Department Field */}
                                                    <div className="space-y-2 relative" ref={deptRef}>
                                                        <div className="flex justify-between items-center ml-1">
                                                            <Label className="text-[10px] font-black uppercase text-gray-500">Department</Label>
                                                            {validationErrors.department && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}
                                                        </div>
                                                        <div className="relative">
                                                            <Input 
                                                                placeholder="Type department..."
                                                                value={formData.department}
                                                                onChange={(e) => {
                                                                    setFormData({...formData, department: e.target.value});
                                                                    if (validationErrors.department) setValidationErrors({...validationErrors, department: false});
                                                                    setOpenDept(true);
                                                                }}
                                                                onFocus={() => setOpenDept(true)}
                                                                className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all px-4 pr-10", validationErrors.department && "border-pink-500/50 bg-pink-500/5 animate-shake")}
                                                            />
                                                            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                                                        </div>

                                                        <AnimatePresence>
                                                            {openDept && (
                                                                <motion.div 
                                                                    initial={{ opacity: 0, y: 10 }}
                                                                    animate={{ opacity: 1, y: 0 }}
                                                                    exit={{ opacity: 0, y: 10 }}
                                                                    className="absolute z-[100] left-0 right-0 top-full mt-2 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl max-h-[280px] overflow-hidden flex flex-col"
                                                                >
                                                                    <Command className="bg-transparent text-white border-none">
                                                                        <CommandList className="no-scrollbar max-h-[280px]">
                                                                            <CommandGroup className="text-white">
                                                                                {filteredDepartments.map((dept) => (
                                                                                    <CommandItem
                                                                                        key={dept}
                                                                                        value={dept}
                                                                                        onSelect={() => {
                                                                                            setFormData({...formData, department: dept});
                                                                                            setOpenDept(false);
                                                                                        }}
                                                                                        className="data-[selected=true]:!bg-pink-600 data-[selected=true]:!text-white hover:!bg-pink-600 hover:!text-white transition-colors cursor-pointer py-3 px-6"
                                                                                    >
                                                                                        <Check className={cn("mr-2 h-4 w-4", formData.department === dept ? "opacity-100" : "opacity-0")} />
                                                                                        {dept}
                                                                                    </CommandItem>
                                                                                ))}
                                                                            </CommandGroup>
                                                                            {filteredDepartments.length === 0 && (
                                                                                <div className="py-6 text-center text-xs text-gray-500 italic">No matches. Using custom entry.</div>
                                                                            )}
                                                                        </CommandList>
                                                                    </Command>
                                                                </motion.div>
                                                            )}
                                                        </AnimatePresence>
                                                    </div>

                                                    {/* 3. Level Field */}
                                                    <div className="space-y-2 relative" ref={levelRef}>
                                                        <div className="flex justify-between items-center ml-1">
                                                            <Label className="text-[10px] font-black uppercase text-gray-500">Academic Level</Label>
                                                            {validationErrors.level && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}
                                                        </div>
                                                        <div className="relative">
                                                            <Input 
                                                                placeholder="100 Level..."
                                                                value={formData.level}
                                                                onChange={(e) => {
                                                                    setFormData({...formData, level: e.target.value});
                                                                    if (validationErrors.level) setValidationErrors({...validationErrors, level: false});
                                                                    setOpenLevel(true);
                                                                }}
                                                                onFocus={() => setOpenLevel(true)}
                                                                className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all px-4 pr-10", validationErrors.level && "border-pink-500/50 bg-pink-500/5 animate-shake")}
                                                            />
                                                            <ChevronsUpDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                                                        </div>

                                                        <AnimatePresence>
                                                            {openLevel && (
                                                                <motion.div 
                                                                    initial={{ opacity: 0, y: 10 }}
                                                                    animate={{ opacity: 1, y: 0 }}
                                                                    exit={{ opacity: 0, y: 10 }}
                                                                    className="absolute z-[100] left-0 right-0 top-full mt-2 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl max-h-[280px] overflow-hidden flex flex-col"
                                                                >
                                                                    <Command className="bg-transparent text-white border-none">
                                                                        <CommandList className="no-scrollbar max-h-[280px]">
                                                                            <CommandGroup className="text-white">
                                                                                {filteredLevels.map((level) => (
                                                                                    <CommandItem
                                                                                        key={level}
                                                                                        value={level}
                                                                                        onSelect={() => {
                                                                                            setFormData({...formData, level: level});
                                                                                            setOpenLevel(false);
                                                                                        }}
                                                                                        className="data-[selected=true]:!bg-pink-600 data-[selected=true]:!text-white hover:!bg-pink-600 hover:!text-white transition-colors cursor-pointer py-3 px-6"
                                                                                    >
                                                                                        <Check className={cn("mr-2 h-4 w-4", formData.level === level ? "opacity-100" : "opacity-0")} />
                                                                                        {level}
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
                                            </>
                                        ) : (
                                            <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-2xl text-xs text-purple-300 flex items-center gap-2">
                                                <Info className="w-4 h-4 shrink-0 text-purple-400" />
                                                <span>Registering as a non-student professional/entrepreneur. No academic fields required!</span>
                                            </div>
                                        )}

                                        {/* Role / Work Type Field */}
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center ml-1">
                                                <Label className="text-[10px] font-black uppercase text-gray-500">Role/Work Type</Label>
                                                {validationErrors.natureOfWork && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}
                                            </div>
                                            <Input 
                                                required 
                                                placeholder={isStudent ? "e.g. Student Entrepreneur, Creative, Freelancer" : "e.g. Founder, Software Engineer, Business Owner, Freelancer"} 
                                                className={cn("bg-black/40 border-white/10 h-12 rounded-xl text-white font-bold transition-all", validationErrors.natureOfWork && "border-pink-500/50 bg-pink-500/5 animate-shake")} 
                                                value={formData.natureOfWork} 
                                                onChange={e => {
                                                    setFormData({...formData, natureOfWork: e.target.value});
                                                    if (validationErrors.natureOfWork) setValidationErrors({...validationErrors, natureOfWork: false});
                                                }} 
                                            />
                                        </div>

                                        <div className="flex gap-3 pt-4">
                                            <Button type="button" variant="ghost" onClick={() => { setStep(1); setValidationErrors({}); }} className="flex-1 h-14 border border-white/5 hover:bg-white/5 font-black uppercase tracking-widest rounded-2xl text-white transition-all">Back</Button>
                                            <Button type="submit" disabled={loading} className="flex-[2] h-14 bg-pink-600 hover:bg-pink-500 font-black uppercase tracking-widest rounded-2xl shadow-[0_20px_60px_rgba(219,39,119,0.3)] text-white transition-all active:scale-95">{loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Join Ecosystem'}</Button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </form>
                    </CardContent>
                </Card>

                <p className="mt-8 text-center text-gray-500 text-sm font-medium">Already part of the ecosystem? <Link to="/login" className="text-pink-500 hover:text-pink-400 font-black uppercase tracking-widest ml-1 underline decoration-2 underline-offset-4">Sign In</Link></p>
            </motion.div>
        </div>
    );
}
