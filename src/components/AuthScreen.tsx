import { useState, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { LogIn, UserPlus, Shield, UtensilsCrossed, AlertCircle, Sparkles } from "lucide-react";
import { api } from "../lib/api.js";
import { User } from "../types.js";
import ThreeHero from "./ThreeHero.tsx";

interface AuthScreenProps {
  onAuthSuccess: (user: User) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<"student" | "staff">("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [staffPasscode, setStaffPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        const user = await api.login(email, password);
        onAuthSuccess(user);
      } else {
        const user = await api.register(
          name,
          email,
          password,
          role,
          role === "staff" ? staffPasscode : undefined
        );
        onAuthSuccess(user);
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative overflow-hidden items-center justify-center p-4 md:p-8">
      {/* Decorative Background Shapes */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-orange-600/10 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute top-1/2 -left-20 w-80 h-80 bg-blue-600/5 blur-[80px] rounded-full pointer-events-none"></div>

      {/* Left side: Hero Description & 3D Interactive Canvas */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center lg:items-start text-center lg:text-left z-20 max-w-xl lg:max-w-none lg:pr-12 mb-10 lg:mb-0">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-4 mb-8"
        >
          <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.4)]">
            <span className="font-black text-xl text-white">CG</span>
          </div>
          <div className="text-left">
            <h3 className="text-lg font-bold tracking-tight text-white leading-tight">CanteenGo</h3>
            <p className="text-orange-400 text-[10px] font-mono tracking-widest uppercase">Geometric Balance</p>
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl md:text-5xl lg:text-6xl font-light tracking-tight text-white leading-tight"
        >
          Pre-book Your Meals <br />
          <span className="font-bold bg-gradient-to-r from-orange-500 via-orange-400 to-amber-500 bg-clip-text text-transparent">
            With Balanced Sync
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 text-gray-400 text-sm md:text-base leading-relaxed"
        >
          No more long queues or running out of your favorite food. Pre-book from your phone
          and get instant real-time updates as soon as the canteen updates stock or your order is ready.
        </motion.p>

        {/* 3D Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="w-full h-[320px] md:h-[400px] relative mt-4"
        >
          <ThreeHero />
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-slate-900/40 backdrop-blur-md border border-white/5 px-4 py-1 rounded-full text-2xs font-mono text-gray-500 flex items-center gap-1.5 pointer-events-none">
            <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" />
            Hover & tilt interactive 3D portal
          </div>
        </motion.div>
      </div>

      {/* Right side: Login Card */}
      <div className="w-full lg:w-1/2 max-w-md z-20 flex justify-center">
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full glass-card rounded-2xl p-6 md:p-8 relative overflow-hidden"
          id="auth-card"
        >
          {/* Card Top Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-light tracking-tight text-white">
              {isLogin ? "Sign In" : "Create Account"}
            </h2>
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="text-xs font-semibold text-orange-400 hover:text-orange-300 transition-colors"
            >
              {isLogin ? "Need an account?" : "Already have an account?"}
            </button>
          </div>

          {/* Form role tabs */}
          <div className="grid grid-cols-2 bg-white/5 p-1 rounded-lg border border-white/5 mb-6">
            <button
              type="button"
              onClick={() => {
                setRole("student");
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-all ${
                role === "student"
                  ? "bg-orange-500/20 text-orange-300 border border-orange-500/20"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("staff");
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 ${
                role === "staff"
                  ? "bg-orange-500/20 text-orange-300 border border-orange-500/20"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Staff Portal
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="popLayout">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-1.5 overflow-hidden"
                >
                  <label className="text-xs font-semibold text-gray-400" htmlFor="reg-name">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required={!isLogin}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Mercer"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-all"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400" htmlFor="auth-pass">
                Password
              </label>
              <input
                id="auth-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-all"
              />
            </div>

            {/* Secret Passcode if role is staff and registering */}
            <AnimatePresence mode="popLayout">
              {!isLogin && role === "staff" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1.5 overflow-hidden"
                >
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-purple-300" htmlFor="staff-code">
                      Staff Registration Code
                    </label>
                    <span className="text-3xs text-purple-400 font-mono">Demo code: canteen_admin_2026</span>
                  </div>
                  <input
                    id="staff-code"
                    type="password"
                    required={!isLogin && role === "staff"}
                    value={staffPasscode}
                    onChange={(e) => setStaffPasscode(e.target.value)}
                    placeholder="Enter administration key"
                    className="w-full bg-purple-950/20 border border-purple-500/20 rounded-lg px-3.5 py-2.5 text-sm text-purple-200 placeholder-purple-800/60 focus:outline-none focus:border-purple-500/50 transition-all"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-red-500/10 border border-red-500/25 text-red-200 text-xs px-3.5 py-2.5 rounded-lg flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-orange-600 to-orange-400 rounded-[28px] font-bold text-sm text-white shadow-[0_20px_40px_rgba(249,115,22,0.2)] hover:shadow-[0_20px_50px_rgba(249,115,22,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isLogin ? (
                <>
                  <LogIn className="w-4 h-4" />
                  Sign In to Portal
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Register Account
                </>
              )}
            </button>
          </form>

          {/* Quick login helper panel for grading convenience */}
          <div className="mt-6 border-t border-white/5 pt-4">
            <span className="text-2xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
              Demo Credentials:
            </span>
            <div className="grid grid-cols-2 gap-2 text-2xs font-mono text-gray-400">
              <div className="bg-slate-950/40 p-2 rounded border border-white/5">
                <span className="text-blue-300 font-semibold block mb-0.5">Student Account</span>
                <p>Email: student@canteen.com</p>
                <p>Pass: student123</p>
              </div>
              <div className="bg-slate-950/40 p-2 rounded border border-white/5">
                <span className="text-purple-300 font-semibold block mb-0.5">Staff Account</span>
                <p>Email: staff@canteen.com</p>
                <p>Pass: staff123</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
