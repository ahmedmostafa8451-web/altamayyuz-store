import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Admin from "./pages/Admin";
import ProductDetail from "@/pages/ProductDetail";
import Account from "@/pages/Account";
import Analysis from "@/pages/Analysis";
import { installUiSounds, readMuted, writeMuted } from "@/lib/uiSounds";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/admin"} component={Admin} />
      <Route path={"/product/:id"} component={ProductDetail} />
      <Route path={"/account"} component={Account} />
      <Route path={"/analysis"} component={Analysis} />
      <Route path={"/analysis/:tool"} component={Analysis} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  const [muted, setMuted] = useState(() => readMuted());
  useEffect(() => installUiSounds(), []);
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
          <button
            type="button"
            className="ui-sound-toggle"
            aria-label={muted ? "تشغيل أصوات التصفح" : "كتم أصوات التصفح"}
            aria-pressed={muted}
            title={muted ? "تشغيل أصوات التصفح" : "كتم أصوات التصفح"}
            onClick={() => { const next = !muted; setMuted(next); writeMuted(next); }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
