import { useRef, useState } from "react";
import { Label, Input, Select } from "../ui/Field";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import { compressImage, isSupportedImage } from "../../utils/imageCompress";
import { scanReceipt } from "../../services/gemini";
import { getLearnedCategory, mapToAppCategory, rememberCategoryCorrection } from "../../utils/receiptLearning";
import { LuCamera, LuUpload, LuX, LuScanLine, LuTriangleAlert, LuRotateCcw, LuCheck, LuImage } from "react-icons/lu";

const STEPS = {
  UPLOAD: "upload",
  PREVIEW: "preview",
  PROCESSING: "processing",
  REVIEW: "review",
  ERROR: "error",
};

const LOW_CONFIDENCE_THRESHOLD = 0.55;

export default function ReceiptScannerModal({ open, onClose, categories, paymentMethods, onSave }) {
  const [step, setStep] = useState(STEPS.UPLOAD);
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [compressed, setCompressed] = useState(null);
  const [error, setError] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [form, setForm] = useState(null);
  const [aiCategory, setAiCategory] = useState("");
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  if (!open) return null;

  const resetAll = () => {
    setStep(STEPS.UPLOAD);
    setDragActive(false);
    setPreviewUrl(null);
    setCompressed(null);
    setError("");
    setScanResult(null);
    setForm(null);
    setAiCategory("");
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!isSupportedImage(file)) {
      setError("Please choose a JPG, PNG, or WEBP image.");
      setStep(STEPS.ERROR);
      return;
    }
    try {
      const { base64Data, mimeType, previewUrl: url } = await compressImage(file);
      setCompressed({ base64Data, mimeType });
      setPreviewUrl(url);
      setStep(STEPS.PREVIEW);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Couldn't process that image. Please try another file.");
      setStep(STEPS.ERROR);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const runScan = async () => {
    if (!compressed) return;
    setStep(STEPS.PROCESSING);
    setError("");
    try {
      const result = await scanReceipt(compressed);
      const learned = getLearnedCategory(result.merchant);
      const mapped = learned || mapToAppCategory(result.category, categories);
      setScanResult(result);
      setAiCategory(result.category || "");
      setForm({
        merchant: result.merchant,
        amount: result.amount ? String(result.amount) : "",
        category: mapped,
        date: result.date || new Date().toISOString().slice(0, 10),
        notes: result.notes,
        paymentMethod: result.paymentMethod || "",
      });
      setStep(STEPS.REVIEW);
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong while scanning. Please try again.");
      setStep(STEPS.ERROR);
    }
  };

  const handleReplace = () => {
    setPreviewUrl(null);
    setCompressed(null);
    setStep(STEPS.UPLOAD);
  };

  const handleSave = () => {
    if (!form) return;
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setError("Enter a valid amount before saving.");
      return;
    }

    // Learn from a manual category correction, keyed by merchant name.
    if (form.merchant && form.category && form.category !== mapToAppCategory(aiCategory, categories)) {
      rememberCategoryCorrection(form.merchant, form.category);
    }

    onSave({
      id: Date.now(),
      type: "expense",
      amount: amt,
      category: form.category,
      description: form.merchant || "Scanned receipt",
      date: form.date ? new Date(form.date).toISOString() : new Date().toISOString(),
      source: "ai-scan",
      paymentMethod: form.paymentMethod || undefined,
      notes: form.notes || undefined,
    });

    handleClose();
  };

  const lowConfidence = scanResult && scanResult.confidence < LOW_CONFIDENCE_THRESHOLD;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={handleClose} />
      <div className="relative w-full max-w-lg card p-7 max-h-[90vh] overflow-y-auto animate-fade-in-up">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary/12 flex items-center justify-center shrink-0">
              <LuScanLine size={20} className="text-primary-light" />
            </div>
            <div>
              <h3 className="text-[0.9375rem] font-semibold text-text-primary tracking-tight">Scan Receipt</h3>
              <p className="text-xs text-text-muted mt-0.5">AI-powered expense capture</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-text-faint hover:text-text-primary hover:bg-bg-inset bg-transparent border-none cursor-pointer shrink-0"
          >
            <LuX size={18} />
          </button>
        </div>

        {step === STEPS.UPLOAD && (
          <div className="flex flex-col items-center text-center">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center py-12 px-6 transition-colors duration-150 ${
                dragActive ? "border-primary bg-primary/5" : "border-border bg-bg-inset"
              }`}
            >
              <LuImage size={30} className="text-text-faint mb-3" />
              <p className="text-sm font-medium text-text-primary">Drag & drop a receipt image</p>
              <p className="text-xs text-text-muted mt-1">JPG, PNG, or WEBP</p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full mt-5">
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                <LuUpload size={16} /> Choose File
              </Button>
              <Button variant="secondary" onClick={() => cameraInputRef.current?.click()}>
                <LuCamera size={16} /> Take Photo
              </Button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>
        )}

        {step === STEPS.PREVIEW && previewUrl && (
          <div className="flex flex-col items-center text-center">
            <div className="w-full rounded-xl overflow-hidden border border-border bg-bg-inset max-h-72 flex items-center justify-center">
              <img src={previewUrl} alt="Receipt preview" className="max-h-72 w-auto object-contain" />
            </div>
            <div className="grid grid-cols-2 gap-3 w-full mt-5">
              <Button variant="secondary" onClick={handleReplace}>
                <LuRotateCcw size={16} /> Replace
              </Button>
              <Button onClick={runScan}>
                <LuScanLine size={16} /> Scan with AI
              </Button>
            </div>
          </div>
        )}

        {step === STEPS.PROCESSING && (
          <div className="flex flex-col items-center text-center py-10">
            <div className="w-14 h-14 rounded-full border-2 border-border border-t-primary animate-spin mb-5" />
            <p className="text-sm font-medium text-text-primary">Reading your receipt…</p>
            <p className="text-xs text-text-muted mt-1">Gemini is extracting the details</p>
          </div>
        )}

        {step === STEPS.ERROR && (
          <div className="flex flex-col items-center text-center py-6">
            <div className="w-12 h-12 rounded-xl bg-danger/12 flex items-center justify-center mb-4">
              <LuTriangleAlert size={20} className="text-danger" />
            </div>
            <p className="text-sm font-medium text-text-primary mb-1">Something went wrong</p>
            <p className="text-xs text-text-muted mb-6 max-w-xs">{error}</p>
            <div className="grid grid-cols-2 gap-3 w-full">
              <Button variant="secondary" onClick={resetAll}>Start Over</Button>
              <Button onClick={compressed ? runScan : () => fileInputRef.current?.click()}>
                <LuRotateCcw size={16} /> Retry
              </Button>
            </div>
          </div>
        )}

        {step === STEPS.REVIEW && form && (
          <div className="flex flex-col">
            {previewUrl && (
              <div className="w-full h-32 rounded-xl overflow-hidden border border-border bg-bg-inset mb-5 flex items-center justify-center">
                <img src={previewUrl} alt="Receipt preview" className="h-full w-auto object-contain" />
              </div>
            )}

            <div className="flex items-center justify-center gap-2 mb-5">
              <Badge tone={lowConfidence ? "warning" : "success"}>
                {lowConfidence ? "Low confidence" : "Looks good"} · {Math.round((scanResult?.confidence || 0) * 100)}%
              </Badge>
            </div>

            {lowConfidence && (
              <div className="flex items-start gap-2 bg-warning/10 border border-warning/30 rounded-xl px-4 py-3 mb-5 text-left">
                <LuTriangleAlert size={15} className="text-warning shrink-0 mt-0.5" />
                <p className="text-xs text-text-secondary">
                  Gemini wasn't fully confident reading this receipt. Please double-check the fields below before saving.
                </p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label>Merchant</Label>
                <Input value={form.merchant} onChange={(e) => setForm({ ...form, merchant: e.target.value })} placeholder="Merchant name" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Amount</Label>
                  <Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div>
                  <Label>Date</Label>
                  <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Category</Label>
                  <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Payment Method</Label>
                  <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                    <option value="">Unspecified</option>
                    {paymentMethods.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                  </Select>
                </div>
              </div>

              <div>
                <Label>Notes (Optional)</Label>
                <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything else worth remembering" />
              </div>

              {scanResult?.items?.length > 0 && (
                <div>
                  <Label>Items Detected</Label>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {scanResult.items.slice(0, 8).map((item, i) => (
                      <span key={i} className="text-[0.6875rem] px-2.5 py-1 rounded-md bg-bg-inset border border-border text-text-muted">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {error && <p className="text-xs text-danger text-center mt-4">{error}</p>}

            <div className="grid grid-cols-2 gap-3 mt-6">
              <Button variant="secondary" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleSave}>
                <LuCheck size={16} /> Save Expense
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
