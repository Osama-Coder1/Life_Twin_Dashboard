import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import Header from "../components/layout/Header";
import { Card, CardHeader } from "../components/ui/Card";
import { Label, Input } from "../components/ui/Field";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import {
  LuDumbbell,
  LuPlus,
  LuTrash2,
  LuActivity,
  LuFlame,
  LuScale,
  LuWheat,
  LuBeef,
  LuDroplet,
  LuCalendarCheck,
  LuHistory,
} from "react-icons/lu";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip);

const defaultWorkoutPlan = [
  { id: 1, day: "Monday", activity: "Chest & Triceps", done: true },
  { id: 2, day: "Tuesday", activity: "Cardio & Abs", done: true },
  { id: 3, day: "Wednesday", activity: "Back & Biceps", done: true },
];

function calcBMI(weightKg, heightCm) {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

function bmiCategory(bmi) {
  if (bmi < 18.5) return { label: "Underweight", tone: "primary" };
  if (bmi < 25) return { label: "Normal", tone: "success" };
  if (bmi < 30) return { label: "Overweight", tone: "warning" };
  return { label: "Obese", tone: "danger" };
}

function calcMacros(weightKg, calories) {
  const protein = Math.round(weightKg * 1.6);
  const fat = Math.round((calories * 0.28) / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  return { protein, carbs, fat };
}

const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
const chartTextColor = "#94a3b8";

export default function FitnessTracker() {
  const { toggleSidebar } = useOutletContext();
  const [uid, setUid] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [result, setResult] = useState(null);
  const [workoutPlan, setWorkoutPlan] = useState(defaultWorkoutPlan);
  const [newWorkout, setNewWorkout] = useState({ day: "", activity: "" });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUid(user.uid);
        const ref = doc(db, "fitness", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          if (data.weight) setWeight(data.weight);
          if (data.height) setHeight(data.height);
          if (data.workoutPlan) setWorkoutPlan(data.workoutPlan);
          if (data.weight && data.height) {
            const bmi = calcBMI(Number(data.weight), Number(data.height));
            const calories = Math.round(Number(data.weight) * 29.3);
            setResult({ bmi, calories, ...calcMacros(Number(data.weight), calories) });
          }
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const saveToFirestore = async (data) => {
    if (!uid) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "fitness", uid), data, { merge: true });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleCalculate = (e) => {
    e.preventDefault();
    const w = Number(weight);
    const h = Number(height);
    if (!w || !h) return;
    const bmi = calcBMI(w, h);
    const calories = Math.round(w * 29.3);
    const macros = calcMacros(w, calories);
    setResult({ bmi, calories, ...macros });
    saveToFirestore({ weight: w, height: h });
  };

  const addWorkout = (e) => {
    e.preventDefault();
    if (!newWorkout.day.trim() || !newWorkout.activity.trim()) return;
    const updated = [...workoutPlan, { id: Date.now(), ...newWorkout, done: false }];
    setWorkoutPlan(updated);
    setNewWorkout({ day: "", activity: "" });
    saveToFirestore({ workoutPlan: updated });
  };

  const toggleWorkout = (id) => {
    const updated = workoutPlan.map((w) => (w.id === id ? { ...w, done: !w.done } : w));
    setWorkoutPlan(updated);
    saveToFirestore({ workoutPlan: updated });
  };

  const removeWorkout = (id) => {
    const updated = workoutPlan.filter((w) => w.id !== id);
    setWorkoutPlan(updated);
    saveToFirestore({ workoutPlan: updated });
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <Header title="Fitness Tracker" subtitle="Track your health & goals" onMenuToggle={toggleSidebar} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => <div key={i} className="card p-6 h-32 animate-pulse" />)}
        </div>
      </div>
    );
  }

  const category = result ? bmiCategory(result.bmi) : null;
  const todaysWorkout = workoutPlan.find((w) => w.day === today);
  const workoutHistory = workoutPlan.filter((w) => w.done);

  const barData = {
    labels: workoutPlan.map((w) => w.day.slice(0, 3)),
    datasets: [{
      data: workoutPlan.map((w) => (w.done ? 1 : 0)),
      backgroundColor: workoutPlan.map((w) => (w.done ? "#8b5cf6" : "#1f2937")),
      borderRadius: 6,
      maxBarThickness: 32,
    }],
  };
  const barOptions = {
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: chartTextColor, font: { size: 11 } } },
      y: { display: false, max: 1.2 },
    },
    maintainAspectRatio: false,
  };

  return (
    <div className="space-y-8">
      <Header title="Fitness Tracker" subtitle="Track your health & goals" onMenuToggle={toggleSidebar} />

      {/* Top: BMI / Calories / Nutrition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="min-h-[300px]">
          <CardHeader icon={LuScale} iconColor="primary" title="BMI Calculator" subtitle="Weight & height" />
          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Weight (kg)</Label>
                <Input type="number" step="0.1" placeholder="e.g. 75" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </div>
              <div>
                <Label>Height (cm)</Label>
                <Input type="number" step="0.1" placeholder="e.g. 178" value={height} onChange={(e) => setHeight(e.target.value)} />
              </div>
            </div>
            <Button type="submit" className="w-full">Calculate BMI</Button>
            {result && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-text-muted">Result</span>
                <Badge tone={category.tone}>{result.bmi.toFixed(1)} · {category.label}</Badge>
              </div>
            )}
            {saving && <p className="text-xs text-text-faint text-center">Saving...</p>}
          </form>
        </Card>

        <Card className="min-h-[300px]">
          <CardHeader icon={LuFlame} iconColor="warning" title="Calories" subtitle="Daily needs" />
          {result ? (
            <div className="flex flex-col items-center justify-center py-4">
              <div className="text-4xl font-bold text-text-primary tracking-tight">{result.calories}</div>
              <div className="text-xs text-text-muted mt-1">kcal / day</div>
              <div className="w-full mt-6 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted">Current Weight</span>
                  <span className="font-semibold text-text-primary">{weight || "--"} kg</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted">Workouts Done</span>
                  <span className="font-semibold text-text-primary">{workoutHistory.length}/{workoutPlan.length}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-text-muted py-8 text-center">
              Calculate your BMI to see calorie needs
            </div>
          )}
        </Card>

        <Card className="min-h-[300px]">
          <CardHeader icon={LuActivity} iconColor="success" title="Nutrition" subtitle="Macro breakdown" />
          {result ? (
            <div className="grid grid-cols-3 gap-3 py-2">
              <div className="bg-bg-inset border border-border rounded-lg p-3.5 text-center">
                <LuBeef size={16} className="text-purple mx-auto mb-2" />
                <div className="text-lg font-bold text-text-primary">{result.protein}g</div>
                <div className="text-[0.65rem] text-text-muted mt-0.5">Protein</div>
              </div>
              <div className="bg-bg-inset border border-border rounded-lg p-3.5 text-center">
                <LuWheat size={16} className="text-warning mx-auto mb-2" />
                <div className="text-lg font-bold text-text-primary">{result.carbs}g</div>
                <div className="text-[0.65rem] text-text-muted mt-0.5">Carbs</div>
              </div>
              <div className="bg-bg-inset border border-border rounded-lg p-3.5 text-center">
                <LuDroplet size={16} className="text-cyan mx-auto mb-2" />
                <div className="text-lg font-bold text-text-primary">{result.fat}g</div>
                <div className="text-[0.65rem] text-text-muted mt-0.5">Fats</div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-text-muted py-8 text-center">
              No nutrition data yet
            </div>
          )}
        </Card>
      </div>

      {/* Middle: Workout Plan / Today's Workout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader icon={LuDumbbell} iconColor="primary" title="Workout Plan" subtitle="Your weekly routine" />
          <form onSubmit={addWorkout} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 mb-5">
            <Input placeholder="Day (e.g. Thursday)" value={newWorkout.day} onChange={(e) => setNewWorkout({ ...newWorkout, day: e.target.value })} />
            <Input placeholder="Activity (e.g. Legs & Shoulders)" value={newWorkout.activity} onChange={(e) => setNewWorkout({ ...newWorkout, activity: e.target.value })} />
            <Button type="submit" variant="secondary"><LuPlus size={16} /> Add</Button>
          </form>
          <div className="space-y-2">
            {workoutPlan.map((w) => (
              <div key={w.id} className="flex items-center gap-3 px-4 h-12 rounded-lg bg-bg-inset border border-border/60">
                <input type="checkbox" checked={w.done} onChange={() => toggleWorkout(w.id)} className="w-4 h-4 accent-success cursor-pointer" />
                <span className="text-sm font-medium text-text-secondary w-24 shrink-0">{w.day}</span>
                <span className={`flex-1 text-sm truncate ${w.done ? "line-through text-text-faint" : "text-text-primary"}`}>{w.activity}</span>
                <button onClick={() => removeWorkout(w.id)} className="text-text-faint hover:text-danger cursor-pointer bg-transparent border-none">
                  <LuTrash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="min-h-[300px]">
          <CardHeader icon={LuCalendarCheck} iconColor="cyan" title="Today's Workout" subtitle={today} />
          {todaysWorkout ? (
            <div className="text-center py-4">
              <div className="text-base font-bold text-text-primary mb-2">{todaysWorkout.activity}</div>
              <Badge tone={todaysWorkout.done ? "success" : "warning"}>
                {todaysWorkout.done ? "Completed" : "Pending"}
              </Badge>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-text-muted py-8 text-center">
              Rest day — no workout scheduled
            </div>
          )}
        </Card>
      </div>

      {/* Bottom: Weekly Progress / Workout History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="min-h-[300px]">
          <CardHeader title="Weekly Progress" subtitle="Completion by day" />
          <div className="h-52 flex-1">
            <Bar data={barData} options={barOptions} />
          </div>
        </Card>

        <Card className="min-h-[300px]">
          <CardHeader icon={LuHistory} iconColor="purple" title="Workout History" subtitle="Completed sessions" />
          {workoutHistory.length === 0 ? (
            <p className="text-sm text-text-muted py-8 text-center">No completed workouts yet</p>
          ) : (
            <div className="space-y-2">
              {workoutHistory.map((w) => (
                <div key={w.id} className="flex items-center justify-between px-4 h-11 rounded-lg bg-bg-inset border border-border/60">
                  <span className="text-sm font-medium text-text-primary">{w.day}</span>
                  <span className="text-xs text-text-muted">{w.activity}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
