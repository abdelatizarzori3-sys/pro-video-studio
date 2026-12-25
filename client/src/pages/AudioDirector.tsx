import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, AudioLines, Download, FileAudio, FileText, Pause, Play, Upload, Wand2 } from "lucide-react";
import { Link } from "wouter";
import { cuesToWords, parseSubtitles, wordsToSrt, type WordCue } from "@/lib/subtitles";

const waveform = Array.from({ length: 96 }, (_, index) => 18 + ((index * 37 + 13) % 76));

export default function AudioDirector() {
  const [words, setWords] = useState<WordCue[]>([]);
  const [audioName, setAudioName] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("استورد ملف SRT أو VTT لبدء مزامنة الكلمات.");
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const subtitleRef = useRef<HTMLInputElement>(null);
  const activeIndex = useMemo(() => words.findIndex(word => currentTime >= word.start && currentTime <= word.end), [words, currentTime]);

  useEffect(() => {
    return () => { if (audioUrl.startsWith("blob:")) URL.revokeObjectURL(audioUrl); };
  }, [audioUrl]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || ["INPUT", "TEXTAREA", "BUTTON"].includes((event.target as HTMLElement)?.tagName)) return;
      event.preventDefault();
      if (playing) audioRef.current?.pause(); else void audioRef.current?.play();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing]);

  const importSubtitles = async (file?: File) => {
    if (!file) return;
    const parsed = parseSubtitles(await file.text());
    if (!parsed.length) { setMessage("لم نعثر على مقاطع ترجمة صالحة. تحقق من تنسيق SRT أو VTT."); return; }
    const converted = cuesToWords(parsed);
    setWords(converted);
    setMessage(`تم استيراد ${parsed.length} مقطعاً وتحويله إلى ${converted.length} كلمة. التوقيت الأولي تقديري ويمكنك تعديله.`);
  };

  const importAudio = (file?: File) => {
    if (!file) return;
    if (audioUrl.startsWith("blob:")) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
    setPlaying(false);
    setCurrentTime(0);
  };

  const updateWord = (index: number, patch: Partial<WordCue>) => {
    setWords(current => current.map((word, i) => i === index ? { ...word, ...patch } : word));
  };

  const seek = (seconds: number) => {
    const safe = Math.max(0, Math.min(duration || seconds, seconds));
    setCurrentTime(safe);
    if (audioRef.current) audioRef.current.currentTime = safe;
  };

  const exportSrt = () => {
    if (!words.length) return;
    const blob = new Blob([wordsToSrt(words)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "pro-video-word-sync.srt";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <div dir="rtl" className="min-h-screen bg-[#0b1220] text-slate-100">
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#101a2b]/95 px-4 py-4 backdrop-blur md:px-8">
      <div className="flex items-center gap-3"><div className="rounded-xl bg-cyan-400/15 p-2 text-cyan-300"><AudioLines size={22}/></div><div><p className="font-black">مخرج الصوت والكلمات</p><p className="text-xs text-slate-400">Audio & Word Sync Studio</p></div></div>
      <Link href="/" className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm font-bold text-slate-300 hover:bg-white/5"><ArrowLeft size={16}/> العودة للاستوديو</Link>
    </header>
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#121f32] p-5">
          <div className="flex items-center gap-2 text-cyan-300"><FileAudio size={18}/><h2 className="font-black">ملف الصوت</h2></div>
          <p className="mt-2 text-sm text-slate-400">ارفع MP3 أو WAV أو M4A للاستماع والتحكم في موضع التشغيل.</p>
          <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav,.m4a" className="hidden" onChange={event => importAudio(event.target.files?.[0])}/>
          <button onClick={() => fileRef.current?.click()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-400/40 bg-cyan-400/5 px-4 py-4 font-bold text-cyan-200 hover:bg-cyan-400/10"><Upload size={17}/> اختيار ملف صوتي</button>
          <p className="mt-2 truncate text-xs text-slate-400">{audioName || "لم يتم اختيار ملف بعد"}</p>
          {audioUrl && <audio ref={audioRef} src={audioUrl} controls className="mt-4 w-full" onLoadedMetadata={event => setDuration(event.currentTarget.duration || 0)} onTimeUpdate={event => setCurrentTime(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}/>}
          <p className="mt-2 text-xs text-slate-500">الملف يعمل محلياً في المتصفح ولا يُرفع إلى الخادم من هذه الصفحة.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#121f32] p-5">
          <div className="flex items-center gap-2 text-violet-300"><FileText size={18}/><h2 className="font-black">استيراد الترجمة</h2></div>
          <p className="mt-2 text-sm text-slate-400">يدعم ملفات SRT وVTT، ثم يقسم كل مقطع إلى كلمات قابلة للتحرير.</p>
          <input ref={subtitleRef} type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" className="hidden" onChange={event => importSubtitles(event.target.files?.[0])}/>
          <button onClick={() => subtitleRef.current?.click()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-violet-400/40 bg-violet-400/5 px-4 py-4 font-bold text-violet-200 hover:bg-violet-400/10"><Upload size={17}/> استيراد SRT / VTT</button>
          <button onClick={exportSrt} disabled={!words.length} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"><Download size={17}/> تصدير ترجمة الكلمات SRT</button>
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[#121f32] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold text-cyan-300">WORD-LEVEL TIMELINE</p><h2 className="mt-1 text-lg font-black">مزامنة الكلمات على الخط الزمني</h2></div><div className="text-xs tabular-nums text-slate-400">{currentTime.toFixed(2)}s / {duration ? duration.toFixed(2) + "s" : "--"}</div></div>
        <div className="mt-5 flex h-16 items-center gap-[3px] overflow-hidden rounded-xl bg-[#0b1525] px-3">{waveform.map((height, index) => <button key={index} onClick={() => seek(duration * index / waveform.length)} title={`انتقال إلى ${(duration * index / waveform.length).toFixed(1)} ثانية`} className="flex-1 rounded-full bg-cyan-400/60 hover:bg-cyan-300" style={{ height: `${height}%` }}/>)}</div>
        <div className="mt-4 flex items-center gap-3"><button onClick={() => playing ? audioRef.current?.pause() : void audioRef.current?.play()} disabled={!audioUrl} className="rounded-full bg-cyan-400 p-3 text-slate-950 disabled:opacity-30">{playing ? <Pause size={18}/> : <Play size={18}/>}</button><input aria-label="موضع التشغيل" type="range" min="0" max={Math.max(duration, 1)} step="0.01" value={Math.min(currentTime, Math.max(duration, 1))} onChange={event => seek(Number(event.target.value))} className="w-full accent-cyan-400"/><span className="w-16 text-left text-xs tabular-nums text-slate-400">{currentTime.toFixed(1)}s</span></div>
        <p className="mt-3 text-sm text-slate-400">{message}</p>
      </section>
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#121f32]">
        <div className="flex items-center justify-between border-b border-white/10 p-5"><div><h2 className="font-black">محرر توقيت كل كلمة</h2><p className="mt-1 text-xs text-slate-400">اضغط على الكلمة للاستماع من بدايتها، وعدّل بداية ونهاية التوقيت يدوياً.</p></div><span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">{words.length} كلمة</span></div>
        {!words.length ? <div className="p-10 text-center text-sm text-slate-500"><Wand2 className="mx-auto mb-3 text-cyan-300" size={26}/>استورد ملف ترجمة لعرض الكلمات هنا.</div> : <div className="max-h-[520px] overflow-auto">
          <div className="grid grid-cols-[minmax(90px,1fr)_110px_110px] gap-3 border-b border-white/10 bg-white/[.03] px-5 py-3 text-xs font-bold text-slate-400"><span>الكلمة</span><span>البداية (ث)</span><span>النهاية (ث)</span></div>
          {words.map((word, index) => <div key={word.id} className={`grid grid-cols-[minmax(90px,1fr)_110px_110px] items-center gap-3 border-b border-white/5 px-5 py-2 ${activeIndex === index ? "bg-cyan-400/10" : "hover:bg-white/[.02]"}`}>
            <button onClick={() => seek(word.start)} className="truncate text-right font-bold text-slate-100 hover:text-cyan-300">{word.text}</button>
            <input aria-label={`بداية ${word.text}`} type="number" min="0" step="0.01" value={word.start.toFixed(2)} onChange={event => updateWord(index, { start: Math.max(0, Number(event.target.value)) })} className="w-full rounded-lg border border-white/10 bg-[#0b1525] px-2 py-2 text-left text-sm tabular-nums"/>
            <input aria-label={`نهاية ${word.text}`} type="number" min="0" step="0.01" value={word.end.toFixed(2)} onChange={event => updateWord(index, { end: Math.max(word.start + 0.01, Number(event.target.value)) })} className="w-full rounded-lg border border-white/10 bg-[#0b1525] px-2 py-2 text-left text-sm tabular-nums"/>
          </div>)}
        </div>}
      </section>
      <p className="text-center text-xs leading-6 text-slate-500">ملاحظة: توزيع الكلمات تلقائياً داخل توقيت كل سطر هو تقدير أولي، وليس تعرّفاً آلياً على الكلام. دقة المزامنة النهائية تتحقق بمراجعة التوقيت أو باستخدام خدمة تفريغ صوتي متخصصة.</p>
    </main>
  </div>;
}
