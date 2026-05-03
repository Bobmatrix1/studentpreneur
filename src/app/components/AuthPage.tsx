import { useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../utils/firebase';
import { Link } from 'react-router-dom';
import { Sparkles, Eye, EyeOff, Lock, Mail, ChevronLeft, Loader2 } from 'lucide-react';
import { cn } from './ui/utils';

interface AuthPageProps {}

export default function AuthPage({}: AuthPageProps) {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, boolean>>({});

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Custom Validation logic
    const errors: Record<string, boolean> = {};
    if (!loginEmail) errors.email = true;
    if (!loginPassword) errors.password = true;

    if (Object.keys(errors).length > 0) {
        setValidationErrors(errors);
        toast.error("Fields missing", {
            description: "Please fill in all required fields."
        });
        return;
    }

    setLoading(true);
    setValidationErrors({});
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      toast.success('Welcome back to the ecosystem!');
    } catch (error: any) {
      console.error("Login Error:", error);
      toast.error(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-black p-4 relative overflow-hidden no-scrollbar">
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; }` }} />
      <div className="absolute inset-0 bg-gradient-to-tr from-pink-900/20 via-black to-blue-900/20 pointer-events-none" />
      
      {/* Back to Home Arrow */}
      <Link to="/" className="fixed top-8 left-8 z-50 flex items-center gap-2 text-gray-500 hover:text-white transition-all group font-black uppercase text-[10px] tracking-widest">
        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/20 transition-all shadow-2xl">
            <ChevronLeft className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
        </div>
        <span className="opacity-0 group-hover:opacity-100 transition-opacity">Back to Home</span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg z-10"
      >
        <Card className="bg-zinc-950 border-white/5 shadow-2xl relative overflow-hidden rounded-[2.5rem]">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-pink-600 to-purple-600" />
          
          <CardHeader className="text-center space-y-2 pt-8">
            <div className="mx-auto w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center shadow-2xl p-2.5 mb-2 overflow-hidden">
              <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
            </div>
            <CardTitle className="text-3xl font-black italic uppercase tracking-tight text-white">
              Login <span className="bg-gradient-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent">StudentPreneur</span>
            </CardTitle>
            <CardDescription className="text-gray-500 font-bold uppercase text-[10px] tracking-widest">
              Access your ecosystem dashboard
            </CardDescription>
          </CardHeader>

          <CardContent className="pb-8 px-8">
            <form onSubmit={handleLogin} className="space-y-6" noValidate>
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                    <Label className="text-[10px] font-black uppercase text-gray-500">Email Address</Label>
                    {validationErrors.email && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}
                </div>
                <div className="relative">
                  <Mail className={cn("absolute left-4 top-3.5 w-5 h-5 transition-colors", validationErrors.email ? "text-pink-500" : "text-gray-700")} />
                  <Input
                    type="email"
                    placeholder="john@gmail.com"
                    value={loginEmail}
                    onChange={(e) => {
                        setLoginEmail(e.target.value);
                        if (validationErrors.email) setValidationErrors({...validationErrors, email: false});
                    }}
                    className={cn(
                        "bg-black/40 border-white/10 h-12 pl-12 rounded-xl focus:border-pink-500/50 text-white font-bold transition-all",
                        validationErrors.email && "border-pink-500/50 bg-pink-500/5 animate-shake"
                    )}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                    <Label className="text-[10px] font-black uppercase text-gray-500">Secure Password</Label>
                    {validationErrors.password && <span className="text-[8px] text-pink-500 font-black uppercase animate-pulse">Required</span>}
                </div>
                <div className="relative">
                  <Lock className={cn("absolute left-4 top-3.5 w-5 h-5 transition-colors", validationErrors.password ? "text-pink-500" : "text-gray-700")} />
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (validationErrors.password) setValidationErrors({...validationErrors, password: false});
                    }}
                    className={cn(
                        "bg-black/40 border-white/10 h-12 pl-12 pr-12 rounded-xl focus:border-pink-500/50 text-white transition-all",
                        validationErrors.password && "border-pink-500/50 bg-pink-500/5 animate-shake"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-14 bg-pink-600 hover:bg-pink-500 font-black uppercase tracking-widest rounded-2xl shadow-[0_20px_60px_rgba(219,39,119,0.3)] text-white transition-all active:scale-95"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Login'}
              </Button>
            </form>

            <div className="mt-10 text-center space-y-6">
                <div className="relative">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
                    <div className="relative flex justify-center text-[10px] uppercase font-black"><span className="bg-zinc-950 px-4 text-gray-600 tracking-widest">New Member?</span></div>
                </div>
                
                <div className="flex flex-col gap-3">
                    <Link to="/register">
                        <Button variant="outline" className="w-full h-12 border-pink-500/20 text-pink-500 font-black uppercase tracking-widest rounded-xl hover:bg-pink-600 hover:text-white transition-all text-[10px]">
                            Register
                        </Button>
                    </Link>
                    <Link to="/partner">
                        <Button variant="outline" className="w-full h-12 border-blue-500/20 text-blue-500 font-black uppercase tracking-widest rounded-xl hover:bg-blue-600 hover:text-white transition-all text-[10px]">
                            Partner with Us
                        </Button>
                    </Link>
                </div>
            </div>
          </CardContent>
        </Card>

        <p className="mt-8 text-center">
          <Link to="/" className="text-gray-600 hover:text-white font-black uppercase text-[10px] tracking-[0.4em] transition-all">
            Back to Home
          </Link>
        </p>
      </motion.div>
    </div>
  );
}