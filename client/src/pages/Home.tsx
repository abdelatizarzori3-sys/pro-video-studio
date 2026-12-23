import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Film, FolderPlus, Clapperboard, Upload, ImagePlus, WandSparkles, Play,
  Pause, Download, Languages, Settings2, Scissors, Music2, Mic2, Type,
  Trash2, Save, Plus, ChevronDown, Check, Clock3, Loader2, Video,
  FileAudio, FileImage, Volume2, VolumeX, Sparkles, LogOut, PanelLeftClose,
  PanelLeftOpen, MonitorPlay, Layers3, ArrowUp, ArrowDown
} from "lucide-react";

type Locale = "ar" | "en";
type Track = "voice" | "music";
const copy = {
  ar: {
    brand: "PRO VIDEO STUDIO", tagline: "استوديو إنتاج الفيديو",
    workspace: "مساحة العمل", projects: "المشاريع", assets: "الوسائط",
    newProject: "مشروع جديد", projectName: "اسم المشروع", save: "حفظ التغييرات",
    saved: "تم الحفظ", unsaved: "تغييرات غير محفوظة", preview: "معاينة الفيديو",
    noMedia: "لا توجد وسائط لهذا المشهد", addMedia: "أضف صورة أو فيديو للمشهد",
    scenes: "المشاهد", addScene: "إضافة مشهد", duration: "المدة بالثواني",
    title: "عنوان المشهد", narration: "نص التعليق / السرد", caption: "النص الظاهر على الشاشة",
    transition: "الانتقال", generate: "إنشاء سيناريو", prompt: "اكتب فكرة الفيديو بالتفصيل...",
    language: "لغة الفيديو", languageHint: "اكتب اسم أي لغة: العربية، English، Français، 日本語...",
    generateImage: "توليد صورة للمشهد", upload: "رفع وسائط", uploadHint: "صور أو فيديو أو صوت — حتى 35MB للملف",
    timeline: "الخط الزمني", videoTrack: "المشاهد", voiceTrack: "التعليق الصوتي", musicTrack: "الموسيقى",
    export: "إنتاج الفيديو", exportHint: "سيتم إنشاء ملف فيديو فعلي بواسطة FFmpeg",
    quality: "الجودة", format: "الصيغة", startExport: "بدء الإنتاج", queued: "في قائمة الانتظار",
    preparing: "تجهيز الملفات", rendering: "ترميز الفيديو", complete: "اكتمل الإنتاج",
    failed: "فشل الإنتاج", download: "تنزيل الفيديو", signIn: "سجّل الدخول للبدء",
    signInHint: "احفظ مشاريعك وارفع الوسائط وأنشئ فيديوهات قابلة للتنزيل.",
    createFirst: "أنشئ مشروعك الأول", chooseProject: "اختر مشروعاً",
    noProjects: "لا توجد مشاريع بعد", noScenes: "لا توجد مشاهد. أضف مشهداً أو أنشئ سيناريو.",
    noSceneSelected: "اختر مشهداً من القائمة للبدء", uploadSuccess: "تم رفع الملف وربطه بالمشروع",
    uploadFailed: "تعذر رفع الملف", sceneSaved: "تم حفظ المشهد", scriptReady: "تم إنشاء السيناريو وحفظ المشاهد",
    scriptFailed: "تعذر إنشاء السيناريو", imageReady: "تم إنشاء الصورة وربطها بالمشهد",
    imageFailed: "تعذر إنشاء الصورة", exportStarted: "أُرسلت مهمة الإنتاج إلى FFmpeg",
    exportFailed: "تعذر بدء الإنتاج", mediaRequired: "أضف صورة أو فيديو لكل مشهد قبل الإنتاج",
    selectScene: "اختر المشهد أولاً", projectCreated: "تم إنشاء المشروع",
    createFailed: "تعذر إنشاء المشروع", rename: "احفظ اسم المشروع",
    noAudio: "ارفع ملف صوتي لإضافته إلى المسار", voice: "تعليق صوتي",
    voiceHint: "النص يُحفظ كترجمة؛ لإضافة صوت مسموع ارفع ملفاً صوتياً إلى مسار التعليق.",
    music: "موسيقى", mute: "كتم الصوت", unmute: "إلغاء الكتم",
    seconds: "ث", signOut: "تسجيل الخروج", status: "حالة المهمة",
    noExport: "لا توجد عملية إنتاج بعد", generating: "جارٍ الإنشاء...",
    uploading: "جارٍ الرفع...", addIdea: "حوّل فكرتك إلى مشاهد قابلة للتحرير",
    studio: "استوديو المونتاج", edit: "تحرير المشهد", assetsEmpty: "لا توجد وسائط مرفوعة",
    allChangesSaved: "كل التغييرات محفوظة على المشروع", realMediaOnly: "المعاينة والإنتاج يعتمدان على ملفاتك الفعلية، لا على مشاهد تجريبية.",
    moveUp: "تحريك للأعلى", moveDown: "تحريك للأسفل", durationTotal: "المدة الإجمالية",
    languageToggle: "English", loading: "جارٍ التحميل", chooseFile: "اختيار ملف"
  },
  en: {
    brand: "PRO VIDEO STUDIO", tagline: "Professional video production",
    workspace: "Workspace", projects: "Projects", assets: "Media",
    newProject: "New project", projectName: "Project name", save: "Save changes",
    saved: "Saved", unsaved: "Unsaved changes", preview: "Video preview",
    noMedia: "No media for this scene", addMedia: "Add an image or video to this scene",
    scenes: "Scenes", addScene: "Add scene", duration: "Duration in seconds",
    title: "Scene title", narration: "Voice-over / narration", caption: "On-screen text",
    transition: "Transition", generate: "Generate script", prompt: "Describe your video idea...",
    language: "Video language", languageHint: "Any language: العربية, English, Français, 日本語...",
    generateImage: "Generate scene image", upload: "Upload media", uploadHint: "Images, video or audio — up to 35MB per file",
    timeline: "Timeline", videoTrack: "Scenes", voiceTrack: "Voice-over", musicTrack: "Music",
    export: "Render video", exportHint: "A real video file will be rendered with FFmpeg",
    quality: "Quality", format: "Format", startExport: "Start render", queued: "Queued",
    preparing: "Preparing files", rendering: "Encoding video", complete: "Render complete",
    failed: "Render failed", download: "Download video", signIn: "Sign in to begin",
    signInHint: "Save projects, upload media and render downloadable videos.",
    createFirst: "Create your first project", chooseProject: "Choose a project",
    noProjects: "No projects yet", noScenes: "No scenes. Add a scene or generate a script.",
    noSceneSelected: "Choose a scene from the list to begin", uploadSuccess: "File uploaded and linked to the project",
    uploadFailed: "Upload failed", sceneSaved: "Scene saved", scriptReady: "Script generated and scenes saved",
    scriptFailed: "Could not generate script", imageReady: "Image generated and linked to the scene",
    imageFailed: "Could not generate image", exportStarted: "Render job submitted to FFmpeg",
    exportFailed: "Could not start render", mediaRequired: "Add an image or video to every scene before rendering",
    selectScene: "Select a scene first", projectCreated: "Project created",
    createFailed: "Could not create project", rename: "Save project name",
    noAudio: "Upload an audio file to add it to the timeline", voice: "Voice-over",
    voiceHint: "Narration is saved as captions; upload an audio file to add audible voice-over.",
    music: "Music", mute: "Mute", unmute: "Unmute", seconds: "s",
    signOut: "Sign out", status: "Job status", noExport: "No render job yet",
    generating: "Generating...", uploading: "Uploading...", addIdea: "Turn your idea into editable scenes",
    studio: "Editing studio", edit: "Edit scene", assetsEmpty: "No uploaded media",
    allChangesSaved: "All changes saved to this project", realMediaOnly: "Preview and rendering use your actual media files, not demo scenes.",
    moveUp: "Move up", moveDown: "Move down", durationTotal: "Total duration",
    languageToggle: "العربية", loading: "Loading", chooseFile: "Choose file"
  }
};

export default function Home() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [locale, setLocale] = useState<Locale>(() => {
    try { return localStorage.getItem("pvs-locale") === "en" ? "en" : "ar"; } catch { return "ar"; }
  });
  const t = copy[locale];
  const [projectId, setProjectId] = useState<number | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [selectedSceneId, setSelectedSceneId] = useState<number | null>(null);
  const [sceneDraft, setSceneDraft] = useState({ title: "", narration: "", visualText: "", durationSeconds: 12, transition: "Dissolve" });
  const [prompt, setPrompt] = useState("");
  const [scriptLanguage, setScriptLanguage] = useState("العربية");
  const [quality, setQuality] = useState<"720p HD" | "1080p HD" | "4K UHD">("1080p HD");
  const [format, setFormat] = useState<"MP4" | "MOV" | "WebM">("MP4");
  const [exportOpen, setExportOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<"script" | "media" | "export">("script");
  const [collapsed, setCollapsed] = useState(false);
  const [dragSceneId, setDragSceneId] = useState<number | null>(null);
  const [playPreview, setPlayPreview] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadModeRef = useRef<"scene" | "audio">("scene");
  const utils = trpc.useUtils();

  useEffect(() => {
    try { localStorage.setItem("pvs-locale", locale); } catch {}
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const projectsQuery = trpc.projects.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  useEffect(() => {
    if (projectsQuery.data?.length && (!projectId || !projectsQuery.data.some(p => p.id === projectId))) {
      setProjectId(projectsQuery.data[0]!.id);
    }
  }, [projectsQuery.data, projectId]);

  const projectQuery = trpc.projects.get.useQuery({ id: projectId ?? 0 }, { enabled: isAuthenticated && projectId !== null });
  const clipsQuery = trpc.projects.timelineClips.useQuery({ projectId: projectId ?? 0 }, { enabled: isAuthenticated && projectId !== null });
  const exportQuery = trpc.projects.latestExport.useQuery({ projectId: projectId ?? 0 }, {
    enabled: isAuthenticated && projectId !== null && exportOpen,
    refetchInterval: exportOpen ? 2500 : false
  });

  const project = projectQuery.data?.project;
  const scenes = projectQuery.data?.scenes ?? [];
  const assets = projectQuery.data?.assets ?? [];
  const selectedScene = scenes.find(s => s.id === selectedSceneId) ?? scenes[0] ?? null;
  const durationTotal = useMemo(() => scenes.reduce((sum, s) => sum + s.durationSeconds, 0), [scenes]);
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const sceneAssets = (sceneId: number) => assets.filter(a => a.sceneId === sceneId);
  const mediaForScene = selectedScene ? (selectedScene.imageUrl
    ? { url: selectedScene.imageUrl, kind: "image" as const }
    : (() => {
        const exact = sceneAssets(selectedScene.id).find(a => a.kind === "video" || a.kind === "image");
        const shared = assets.find(a => a.sceneId === null && (a.kind === "video" || a.kind === "image"));
        const asset = exact ?? shared;
        return asset ? { url: asset.url, kind: asset.kind as "image" | "video" } : null;
      })()) : null;

  useEffect(() => {
    if (project?.title) { setProjectTitle(project.title); setTitleDraft(project.title); }
  }, [project?.id, project?.title]);
  useEffect(() => {
    if (selectedScene) setSceneDraft({
      title: selectedScene.title,
      narration: selectedScene.narration ?? "",
      visualText: selectedScene.visualText ?? "",
      durationSeconds: selectedScene.durationSeconds,
      transition: selectedScene.transition ?? "Dissolve"
    });
  }, [selectedScene?.id, selectedScene?.title, selectedScene?.narration, selectedScene?.visualText, selectedScene?.durationSeconds, selectedScene?.transition]);

  const createProject = trpc.projects.create.useMutation({
    onSuccess: async (id) => {
      setProjectId(id);
      await utils.projects.list.invalidate();
      await utils.projects.get.invalidate({ id });
      toast.success(t.projectCreated);
    },
    onError: () => toast.error(t.createFailed)
  });
  const renameProject = trpc.projects.update.useMutation({
    onSuccess: async () => { await utils.projects.list.invalidate(); await utils.projects.get.invalidate({ id: projectId! }); toast.success(t.saved); },
    onError: () => toast.error(t.createFailed)
  });
  const addScene = trpc.projects.addScene.useMutation({
    onSuccess: async () => { await utils.projects.get.invalidate({ id: projectId! }); toast.success(t.sceneSaved); },
    onError: () => toast.error(t.sceneSaved)
  });
  const updateScene = trpc.projects.updateScene.useMutation({
    onSuccess: async () => { await utils.projects.get.invalidate({ id: projectId! }); toast.success(t.sceneSaved); },
    onError: () => toast.error(t.sceneSaved)
  });
  const reorderScenes = trpc.projects.reorderScenes.useMutation({
    onSuccess: async () => { await utils.projects.get.invalidate({ id: projectId! }); },
    onError: () => toast.error(t.sceneSaved)
  });
  const generateScript = trpc.projects.generateScript.useMutation();
  const generateImage = trpc.projects.generateImage.useMutation({
    onSuccess: async () => { await utils.projects.get.invalidate({ id: projectId! }); toast.success(t.imageReady); },
    onError: (error) => toast.error(error.message || t.imageFailed)
  });
  const uploadAsset = trpc.projects.uploadAsset.useMutation();
  const createClip = trpc.projects.createTimelineClip.useMutation({
    onSuccess: async () => { await utils.projects.timelineClips.invalidate({ projectId: projectId! }); }
  });
  const updateClip = trpc.projects.updateTimelineClip.useMutation({
    onSuccess: async () => { await utils.projects.timelineClips.invalidate({ projectId: projectId! }); }
  });
  const requestExport = trpc.projects.requestExport.useMutation({
    onSuccess: async () => { toast.success(t.exportStarted); await utils.projects.latestExport.invalidate({ projectId: projectId! }); setExportOpen(true); },
    onError: (error) => toast.error(error.message || t.exportFailed)
  });

  const handleCreateProject = () => createProject.mutate({ title: locale === "ar" ? "مشروع فيديو جديد" : "New video project", description: "Video production project" });
  const saveScene = () => {
    if (!selectedScene || !projectId) return;
    updateScene.mutate({ projectId, sceneId: selectedScene.id, ...sceneDraft, durationSeconds: Math.max(1, Math.min(5400, Number(sceneDraft.durationSeconds) || 1)) });
  };
  const handleGenerateScript = async () => {
    if (!projectId) return;
    if (prompt.trim().length < 10) { toast.info(locale === "ar" ? "اكتب وصفاً أطول للفكرة (10 أحرف على الأقل)" : "Please describe your idea in at least 10 characters"); return; }
    try {
      const result = await generateScript.mutateAsync({ projectId, prompt, tone: "Cinematic documentary", scriptLanguage: scriptLanguage.trim() || "العربية" });
      const generated = (result as { title?: string; scenes?: Array<{ title: string; durationSeconds: number; narration: string; visualText: string; transition: string }> }).scenes ?? [];
      if (!generated.length) throw new Error("The script provider returned no scenes");
      for (let index = 0; index < Math.min(generated.length, scenes.length); index += 1) {
        const scene = generated[index]!;
        await updateScene.mutateAsync({ projectId, sceneId: scenes[index]!.id, title: scene.title, durationSeconds: scene.durationSeconds, narration: scene.narration, visualText: scene.visualText, transition: scene.transition });
      }
      for (const scene of generated.slice(scenes.length, 24)) {
        await addScene.mutateAsync({ projectId, title: scene.title, durationSeconds: scene.durationSeconds, narration: scene.narration, visualText: scene.visualText, transition: scene.transition });
      }
      if (result.title) await renameProject.mutateAsync({ id: projectId, title: result.title.slice(0, 255) });
      await utils.projects.get.invalidate({ id: projectId });
      toast.success(t.scriptReady);
    } catch (error) { toast.error(error instanceof Error ? error.message : t.scriptFailed); }
  };
  const handleGenerateImage = () => {
    if (!selectedScene || !projectId) { toast.info(t.selectScene); return; }
    const imagePrompt = [sceneDraft.title, sceneDraft.visualText, sceneDraft.narration, "cinematic film still, high detail, widescreen composition"].filter(Boolean).join(". ");
    generateImage.mutate({ projectId, sceneId: selectedScene.id, prompt: imagePrompt });
  };
  const handleFileUpload = async (file?: File) => {
    if (!file || !projectId) return;
    if (file.size > 35 * 1024 * 1024) { toast.error("35MB maximum file size"); return; }
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read file"));
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid file data"));
        reader.readAsDataURL(file);
      });
      const uploaded = await uploadAsset.mutateAsync({
        projectId,
        ...(uploadModeRef.current === "scene" && selectedScene ? { sceneId: selectedScene.id } : {}),
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        dataBase64: data
      });
      if (file.type.startsWith("audio/")) {
        const durationSeconds = await new Promise<number>(resolve => {
          const objectUrl = URL.createObjectURL(file);
          const audio = new Audio();
          audio.preload = "metadata";
          audio.onloadedmetadata = () => { const duration = Math.ceil(audio.duration); URL.revokeObjectURL(objectUrl); resolve(Number.isFinite(duration) && duration > 0 ? duration : 30); };
          audio.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(30); };
          audio.src = objectUrl;
        });
        await createClip.mutateAsync({
          projectId, track: uploadModeRef.current === "audio" ? "music" : "voice",
          name: file.name, startSeconds: 0, durationSeconds, volume: 85, assetUrl: uploaded.url
        });
      }
      await utils.projects.get.invalidate({ id: projectId });
      toast.success(t.uploadSuccess);
    } catch (error) { toast.error(error instanceof Error ? error.message : t.uploadFailed); }
  };
  const handleExport = () => {
    if (!projectId || !scenes.length) { toast.info(t.noScenes); return; }
    const missing = scenes.filter(scene => !scene.imageUrl && !assets.some(a => a.sceneId === scene.id && (a.kind === "image" || a.kind === "video")) && !assets.some(a => a.sceneId === null && (a.kind === "image" || a.kind === "video")));
    if (missing.length) { toast.error(t.mediaRequired); setSelectedSceneId(missing[0]!.id); setActivePanel("media"); return; }
    requestExport.mutate({ projectId, quality, format });
  };

  const statusLabel = (status?: string | null) => {
    if (status === "queued") return t.queued;
    if (status === "preparing") return t.preparing;
    if (status === "rendering") return t.rendering;
    if (status === "complete") return t.complete;
    if (status === "failed") return t.failed;
    return t.noExport;
  };
  const handleReorder = (targetId: number) => {
    if (!projectId || dragSceneId === null || dragSceneId === targetId) return;
    const ids = scenes.map(s => s.id);
    const from = ids.indexOf(dragSceneId), to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1); ids.splice(to, 0, dragSceneId);
    setDragSceneId(null);
    reorderScenes.mutate({ projectId, sceneIds: ids });
  };
  const startUpload = (mode: "scene" | "audio") => {
    uploadModeRef.current = mode;
    fileRef.current?.click();
  };
  const durationLabel = formatTime(durationTotal);

  if (!isAuthenticated) {
    return <div className="pvs-login" dir={locale === "ar" ? "rtl" : "ltr"}>
      <button className="pvs-locale" onClick={() => setLocale(locale === "ar" ? "en" : "ar")}><Languages size={16}/>{t.languageToggle}</button>
      <div className="pvs-login-card">
        <div className="pvs-logo"><Clapperboard size={24}/></div>
        <p className="pvs-kicker">{t.brand}</p><h1>{t.signIn}</h1><p>{t.signInHint}</p>
        <button className="pvs-primary" onClick={() => startLogin()}>{t.signIn}</button>
      </div>
    </div>;
  }

  return <div className="pvs-app" dir={locale === "ar" ? "rtl" : "ltr"}>
    <header className="pvs-topbar">
      <div className="pvs-brand"><div className="pvs-logo"><Clapperboard size={19}/></div><div><strong>{t.brand}</strong><small>{t.tagline}</small></div></div>
      <div className="pvs-project-select">
        <FolderPlus size={16}/>
        <select aria-label={t.chooseProject} value={projectId ?? ""} onChange={e => { setProjectId(Number(e.target.value)); setSelectedSceneId(null); }}>
          {projectsQuery.data?.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button className="pvs-icon-btn" onClick={handleCreateProject} title={t.newProject}><Plus size={17}/></button>
      </div>
      <div className="pvs-top-actions">
        <button className="pvs-icon-btn" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} title={t.languageToggle}><Languages size={17}/><span>{t.languageToggle}</span></button>
        <span className="pvs-user">{user?.name ?? user?.email ?? "Creator"}</span>
        <button className="pvs-icon-btn" onClick={() => void logout()} title={t.signOut}><LogOut size={17}/></button>
      </div>
    </header>

    {projectsQuery.isLoading || (projectId !== null && projectQuery.isLoading) ? <div className="pvs-loading"><Loader2 className="spin" size={24}/>{t.loading}</div> :
    !projectsQuery.data?.length || projectId === null ? <div className="pvs-empty-project"><div className="pvs-logo"><Film size={28}/></div><h1>{t.noProjects}</h1><button className="pvs-primary" onClick={handleCreateProject}><Plus size={17}/>{t.createFirst}</button></div> :
    <main className={`pvs-layout ${collapsed ? "is-collapsed" : ""}`}>
      <aside className="pvs-sidebar">
        <button className="pvs-collapse" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={17}/> : <PanelLeftClose size={17}/>}</button>
        <div className="pvs-nav-label">{t.workspace}</div>
        <button className={`pvs-nav-item ${activePanel === "script" ? "active" : ""}`} onClick={() => setActivePanel("script")}><WandSparkles size={17}/><span>{t.generate}</span></button>
        <button className={`pvs-nav-item ${activePanel === "media" ? "active" : ""}`} onClick={() => setActivePanel("media")}><Layers3 size={17}/><span>{t.assets}</span></button>
        <button className={`pvs-nav-item ${activePanel === "export" ? "active" : ""}`} onClick={() => setActivePanel("export")}><MonitorPlay size={17}/><span>{t.export}</span></button>
        <div className="pvs-sidebar-bottom"><span>{t.durationTotal}</span><strong>{durationLabel}</strong><small>{scenes.length} {t.scenes}</small></div>
      </aside>

      <section className="pvs-editor">
        <div className="pvs-editor-heading">
          <div className="pvs-title-wrap"><span className="pvs-kicker">{t.studio}</span><input aria-label={t.projectName} value={titleDraft} onChange={e => setTitleDraft(e.target.value)} /></div>
          <div className="pvs-heading-actions">
            <button className="pvs-secondary" disabled={!titleDraft.trim() || titleDraft === project?.title || renameProject.isPending} onClick={() => renameProject.mutate({ id: projectId, title: titleDraft.trim() })}><Save size={15}/>{t.rename}</button>
            <button className="pvs-primary pvs-export-shortcut" onClick={() => { setActivePanel("export"); setExportOpen(true); }}><Download size={16}/>{t.export}</button>
          </div>
        </div>

        <div className="pvs-preview-card">
          <div className="pvs-preview-head"><span><MonitorPlay size={16}/>{t.preview}</span><span>{selectedScene ? `${selectedScene.sceneIndex ? String(selectedScene.sceneIndex).padStart(2,"0") : ""} / ${scenes.length}` : "—"}</span></div>
          <div className="pvs-preview-stage">
            {mediaForScene ? mediaForScene.kind === "video"
              ? <video key={mediaForScene.url} src={mediaForScene.url} controls playsInline className="pvs-preview-media" />
              : <img src={mediaForScene.url} alt={selectedScene?.title ?? "Scene media"} className="pvs-preview-media" />
              : <div className="pvs-no-media"><FileImage size={35}/><strong>{t.noMedia}</strong><span>{t.addMedia}</span></div>}
            {selectedScene && <div className="pvs-preview-caption"><strong>{selectedScene.visualText || selectedScene.title}</strong><span>{selectedScene.narration}</span></div>}
          </div>
          <div className="pvs-preview-foot"><span>{selectedScene ? selectedScene.title : t.noSceneSelected}</span><span>{selectedScene ? `${selectedScene.durationSeconds}s` : "00:00"}</span></div>
        </div>

        <div className="pvs-section-heading"><div><h2>{t.scenes}</h2><small>{t.realMediaOnly}</small></div><button className="pvs-secondary" onClick={() => addScene.mutate({ projectId, title: locale === "ar" ? "مشهد جديد" : "New scene", durationSeconds: 12, narration: "", visualText: "", transition: "Dissolve" })}><Plus size={15}/>{t.addScene}</button></div>
        <div className="pvs-scene-strip">
          {scenes.length ? scenes.map((scene, index) => {
            const thumb = scene.imageUrl || sceneAssets(scene.id).find(a => a.kind === "image" || a.kind === "video")?.url;
            return <button key={scene.id} draggable onDragStart={() => setDragSceneId(scene.id)} onDragOver={e => e.preventDefault()} onDrop={() => handleReorder(scene.id)} onClick={() => setSelectedSceneId(scene.id)} className={`pvs-scene-card ${selectedScene?.id === scene.id ? "selected" : ""}`}>
              <div className="pvs-scene-thumb">{thumb ? <img src={thumb} alt=""/> : <span>{String(index + 1).padStart(2,"0")}</span>}<small>{scene.durationSeconds}s</small></div>
              <strong>{scene.title}</strong><span>{scene.imageUrl || sceneAssets(scene.id).some(a => a.kind === "image" || a.kind === "video") ? <Check size={12}/> : <Upload size={12}/>} {scene.imageUrl || sceneAssets(scene.id).some(a => a.kind === "image" || a.kind === "video") ? t.saved : t.addMedia}</span>
            </button>;
          }) : <div className="pvs-empty-inline">{t.noScenes}</div>}
        </div>

        <div className="pvs-timeline">
          <div className="pvs-section-heading"><div><h2>{t.timeline}</h2><small>{durationLabel} · {scenes.length} {t.scenes}</small></div><button className="pvs-secondary" onClick={() => startUpload("audio")}><Upload size={14}/>{t.upload}</button></div>
          <div className="pvs-track"><label><Clapperboard size={14}/>{t.videoTrack}</label><div className="pvs-track-content">{scenes.map((scene, index) => <button key={scene.id} onClick={() => setSelectedSceneId(scene.id)} className={`pvs-track-scene ${selectedScene?.id === scene.id ? "selected" : ""}`} style={{ flex: Math.max(1, scene.durationSeconds) }}><span>{index + 1}. {scene.title}</span><small>{scene.durationSeconds}s</small></button>)}</div></div>
          {(["voice", "music"] as Track[]).map(track => <div className="pvs-track" key={track}><label>{track === "voice" ? <Mic2 size={14}/> : <Music2 size={14}/>}{track === "voice" ? t.voiceTrack : t.musicTrack}</label><div className="pvs-track-content pvs-audio-track">{(clipsQuery.data ?? []).filter(c => c.track === track).map(clip => <div key={clip.id} className="pvs-audio-clip" style={{ marginInlineStart: `${clip.startSeconds / Math.max(1,durationTotal) * 100}%` }}><span>{clip.name}</span><small>{clip.durationSeconds}s</small><input aria-label="Clip start" title="Start position" type="range" min="0" max={Math.max(1, durationTotal)} value={clip.startSeconds} onChange={e => updateClip.mutate({ projectId, clipId: clip.id, startSeconds: Number(e.target.value) })}/><button title={clip.muted ? t.unmute : t.mute} onClick={() => updateClip.mutate({ projectId, clipId: clip.id, muted: !clip.muted })}>{clip.muted ? <VolumeX size={13}/> : <Volume2 size={13}/>}</button><input aria-label="Volume" type="range" min="0" max="100" value={clip.volume} onChange={e => updateClip.mutate({ projectId, clipId: clip.id, volume: Number(e.target.value) })}/></div>)}{!(clipsQuery.data ?? []).some(c => c.track === track) && <span className="pvs-track-empty">{track === "voice" ? t.noAudio : t.noAudio}</span>}</div></div>)}
        </div>
      </section>

      <aside className="pvs-inspector">
        <div className="pvs-inspector-tabs">
          <button className={activePanel === "script" ? "active" : ""} onClick={() => setActivePanel("script")}><WandSparkles size={15}/></button>
          <button className={activePanel === "media" ? "active" : ""} onClick={() => setActivePanel("media")}><FileImage size={15}/></button>
          <button className={activePanel === "export" ? "active" : ""} onClick={() => setActivePanel("export")}><Download size={15}/></button>
        </div>

        {activePanel === "script" && <div className="pvs-panel-content">
          <span className="pvs-kicker">{t.generate}</span><h2>{t.addIdea}</h2>
          <label>{t.prompt}</label><textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={6} placeholder={t.prompt}/>
          <label>{t.language}</label><input value={scriptLanguage} onChange={e => setScriptLanguage(e.target.value)} maxLength={80} placeholder={t.languageHint}/>
          <small>{t.languageHint}</small>
          <button className="pvs-primary pvs-wide" disabled={generateScript.isPending || !projectId} onClick={() => void handleGenerateScript()}>{generateScript.isPending ? <Loader2 className="spin" size={15}/> : <Sparkles size={15}/>}{generateScript.isPending ? t.generating : t.generate}</button>
          <div className="pvs-divider"/>
          {selectedScene && <><h3>{t.edit}</h3><label>{t.title}</label><input value={sceneDraft.title} onChange={e => setSceneDraft(s => ({...s,title:e.target.value}))}/><label>{t.duration}</label><input type="number" min="1" max="5400" value={sceneDraft.durationSeconds} onChange={e => setSceneDraft(s => ({...s,durationSeconds:Number(e.target.value)}))}/><label>{t.narration}</label><small>{t.voiceHint}</small><textarea rows={4} value={sceneDraft.narration} onChange={e => setSceneDraft(s => ({...s,narration:e.target.value}))}/><label>{t.caption}</label><textarea rows={2} value={sceneDraft.visualText} onChange={e => setSceneDraft(s => ({...s,visualText:e.target.value}))}/><label>{t.transition}</label><select value={sceneDraft.transition} onChange={e => setSceneDraft(s => ({...s,transition:e.target.value}))}><option>Dissolve</option><option>Fade</option><option>Wipe</option><option>Cut</option></select><button className="pvs-secondary pvs-wide" onClick={saveScene}><Save size={14}/>{t.save}</button><button className="pvs-secondary pvs-wide" disabled={generateImage.isPending} onClick={handleGenerateImage}>{generateImage.isPending ? <Loader2 className="spin" size={14}/> : <ImagePlus size={14}/>}{t.generateImage}</button></>}
        </div>}

        {activePanel === "media" && <div className="pvs-panel-content">
          <span className="pvs-kicker">{t.assets}</span><h2>{t.upload}</h2><p>{t.uploadHint}</p>
          <button className="pvs-upload-zone" onClick={() => startUpload("scene")}><Upload size={25}/><strong>{t.chooseFile}</strong><small>{t.addMedia}</small></button>
          <button className="pvs-secondary pvs-wide" onClick={() => startUpload("audio")}><FileAudio size={15}/>{t.voiceTrack} / {t.musicTrack}</button>
          <div className="pvs-asset-list">{assets.length ? assets.map(asset => <div key={asset.id} className="pvs-asset-item">{asset.kind === "video" ? <Video size={16}/> : asset.kind === "audio" ? <FileAudio size={16}/> : <FileImage size={16}/>}<span>{asset.name}</span><small>{asset.kind}</small></div>) : <span>{t.assetsEmpty}</span>}</div>
        </div>}

        {activePanel === "export" && <div className="pvs-panel-content">
          <span className="pvs-kicker">{t.export}</span><h2>{t.exportHint}</h2>
          <label>{t.quality}</label><select value={quality} onChange={e => setQuality(e.target.value as typeof quality)}><option>720p HD</option><option>1080p HD</option><option>4K UHD</option></select>
          <label>{t.format}</label><select value={format} onChange={e => setFormat(e.target.value as typeof format)}><option>MP4</option><option>MOV</option><option>WebM</option></select>
          <button className="pvs-primary pvs-wide" disabled={requestExport.isPending || !scenes.length} onClick={handleExport}>{requestExport.isPending ? <Loader2 className="spin" size={15}/> : <Download size={15}/>}{t.startExport}</button>
          <div className="pvs-divider"/>
          <label>{t.status}</label><div className="pvs-job-status"><strong>{statusLabel(exportQuery.data?.status)}</strong><span>{exportQuery.data?.progress ?? 0}%</span></div>
          <div className="pvs-progress"><i style={{width:`${exportQuery.data?.progress ?? 0}%`}}/></div>
          {exportQuery.data?.status === "complete" && exportQuery.data.outputUrl && <a className="pvs-primary pvs-wide" href={exportQuery.data.outputUrl} target="_blank" rel="noreferrer"><Download size={15}/>{t.download}</a>}
          {exportQuery.data?.status === "failed" && <p className="pvs-error">{t.failed}</p>}
        </div>}
      </aside>
    </main>}
    <input ref={fileRef} type="file" hidden accept="image/*,video/*,audio/*" onChange={e => { void handleFileUpload(e.target.files?.[0]); e.currentTarget.value = ""; }}/>
  </div>;
}
