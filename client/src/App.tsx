import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, Link } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import AudioDirector from "./pages/AudioDirector";

function HomeWithDirectorLink() {
  return (
    <>
      <Home />
      <Link
        href="/director"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-cyan-300/30 bg-slate-950 px-4 py-3 text-sm font-black text-cyan-100 shadow-2xl shadow-cyan-950/30 transition hover:bg-cyan-900"
      >
        <span aria-hidden="true">♫</span>
        مخرج الصوت والكلمات
      </Link>
    </>
  );
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={HomeWithDirectorLink} />
      <Route path={"/director"} component={AudioDirector} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
