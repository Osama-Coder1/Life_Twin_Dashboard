import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import Button from "../components/ui/Button";
import {
  LuEye,
  LuEyeOff,
  LuTarget,
  LuShieldCheck,
  LuTrendingUp,
  LuUser,
  LuCamera,
  LuSparkles,
} from "react-icons/lu";

const features = [
  { icon: LuTarget, title: "Personalized for you", text: "We'll tailor everything to your goals and lifestyle.", color: "text-cyan" },
  { icon: LuShieldCheck, title: "Your data is secure", text: "We take your privacy seriously and keep your data safe.", color: "text-success" },
  { icon: LuTrendingUp, title: "All in one place", text: "Track your finances, fitness, tasks and more in one dashboard.", color: "text-primary-light" },
];

function Field({ label, suffix, className = "", ...props }) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-text-secondary mb-2 tracking-wide">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          className="w-full h-12 px-4 bg-bg-inset border border-border rounded-lg text-sm
            text-text-primary placeholder-text-faint focus-ring transition-colors duration-150"
        />
        {suffix && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-text-faint text-sm">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [photo, setPhoto] = useState(null);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "", password: "", name: "", work: "", age: "", height: "", weight: "", monthlyIncome: "",
  });

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isLogin && !agreed) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, form.email, form.password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
        await setDoc(doc(db, "users", cred.user.uid), {
          name: form.name, work: form.work, age: form.age, height: form.height,
          weight: form.weight, monthlyIncome: form.monthlyIncome, photo: photo || null,
        });
        if (form.weight && form.height) {
          await setDoc(doc(db, "fitness", cred.user.uid), { weight: Number(form.weight), height: Number(form.height) }, { merge: true });
        }
        if (form.monthlyIncome) {
          await setDoc(doc(db, "finance", cred.user.uid), {
            transactions: [{ id: Date.now(), type: "income", amount: Number(form.monthlyIncome), category: "Income", description: "Monthly Income", date: new Date().toISOString() }],
          }, { merge: true });
        }
      }
      navigate("/");
    } catch (err) {
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-page flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-[42%] relative overflow-hidden flex-col p-14 xl:p-20 bg-bg-sidebar border-r border-border">
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-primary/18 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple/16 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />

        <div className="relative z-10 flex flex-col h-full">
          <div className="flex items-center gap-2.5 mb-20">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-purple flex items-center justify-center shadow-glow-primary">
              <LuSparkles size={17} className="text-white" />
            </div>
            <span className="text-xl font-bold text-text-primary tracking-tight">Life Twin</span>
          </div>

          <h1 className="text-4xl font-bold text-text-primary leading-tight mb-4 tracking-tight">
            {isLogin ? "Welcome Back" : "Create Your Account"}
          </h1>
          <p className="text-base text-text-muted leading-relaxed max-w-sm">
            {isLogin ? "Sign in to continue managing your life dashboard." : "Let's get to know you better so we can personalize your experience."}
          </p>

          <div className="flex flex-col gap-6 mt-auto">
            {features.map((f) => (
              <div key={f.title} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-bg-card border border-border flex items-center justify-center shrink-0">
                  <f.icon size={18} className={f.color} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-text-primary">{f.title}</div>
                  <div className="text-xs text-text-muted mt-1 leading-snug">{f.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex justify-center py-16 px-6 md:px-16 overflow-y-auto">
        <div className={`w-full ${isLogin ? "max-w-[420px]" : "max-w-[600px]"} my-auto`}>
          <h2 className="text-3xl font-bold text-text-primary mb-2 tracking-tight">
            {isLogin ? "Sign In" : "Create Account"}
          </h2>
          <p className="text-text-muted text-sm mb-8">
            {isLogin ? "Enter your credentials to access your account." : "Please fill in the information below to get started."}
          </p>

          {error && (
            <div className="mb-6 px-4 py-3 bg-danger/10 border border-danger/25 rounded-lg text-sm text-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div className="flex justify-center mb-2">
                  <label className="relative cursor-pointer">
                    <div className="w-24 h-24 rounded-full bg-bg-inset border-2 border-border flex items-center justify-center overflow-hidden">
                      {photo ? <img src={photo} alt="Profile" className="w-full h-full object-cover" /> : <LuUser size={34} className="text-text-faint" />}
                    </div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary border-2 border-bg-page flex items-center justify-center">
                      <LuCamera size={14} className="text-white" />
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Full Name" type="text" placeholder="Enter your full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <Field label="Work / Profession" type="text" placeholder="What do you do?" value={form.work} onChange={(e) => setForm({ ...form, work: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Age" type="number" placeholder="Enter your age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
                  <Field label="Monthly Income" type="number" placeholder="0.00" suffix="$" value={form.monthlyIncome} onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Height" type="number" placeholder="0" suffix="cm" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
                  <Field label="Weight" type="number" placeholder="0" suffix="kg" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
                </div>
              </>
            )}

            <Field label="Email Address" type="email" placeholder="Enter your email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-2 tracking-wide">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full h-12 px-4 bg-bg-inset border border-border rounded-lg text-sm text-text-primary placeholder-text-faint focus-ring transition-colors duration-150"
                  placeholder={isLogin ? "Enter your password" : "Create a password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-faint bg-transparent border-none cursor-pointer">
                  {showPassword ? <LuEyeOff size={18} /> : <LuEye size={18} />}
                </button>
              </div>
              {!isLogin && <p className="text-xs text-text-muted mt-2">Use at least 8 characters with a mix of letters, numbers & symbols.</p>}
            </div>

            {!isLogin && (
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 w-4 h-4 accent-primary cursor-pointer" />
                <span className="text-sm text-text-secondary">
                  I agree to the <span className="text-primary-light font-medium">Terms of Service</span> and <span className="text-primary-light font-medium">Privacy Policy</span>
                </span>
              </label>
            )}

            <Button type="submit" disabled={loading} size="lg" className="w-full">
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
            </Button>
          </form>

          <div className="text-center mt-8">
            <span className="text-sm text-text-muted">{isLogin ? "Don't have an account? " : "Already have an account? "}</span>
            <button onClick={() => setIsLogin(!isLogin)} className="bg-transparent border-none text-primary-light cursor-pointer text-sm font-semibold">
              {isLogin ? "Sign Up" : "Log in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
