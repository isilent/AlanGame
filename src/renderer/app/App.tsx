import { useEffect, useMemo, useState } from "react";
import { GamePage } from "../pages/GamePage";
import { LobbyPage } from "../pages/LobbyPage";
import { gameModules } from "../gameRegistry";

function getRouteFromHash() {
  const hash = window.location.hash.replace(/^#/, "");

  if (hash.startsWith("/game/")) {
    return hash;
  }

  return "/";
}

export function App() {
  const [route, setRoute] = useState(getRouteFromHash);

  useEffect(() => {
    const handleHashChange = () => setRoute(getRouteFromHash());

    window.addEventListener("hashchange", handleHashChange);

    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const selectedGameId = useMemo(() => {
    if (!route.startsWith("/game/")) {
      return undefined;
    }

    return route.split("/")[2];
  }, [route]);

  const navigate = (nextRoute: string) => {
    window.location.hash = nextRoute === "/" ? "" : nextRoute;
    setRoute(nextRoute);
  };

  if (selectedGameId) {
    const game = gameModules.find((candidate) => candidate.manifest.id === selectedGameId);

    if (game) {
      return <GamePage game={game} onBack={() => navigate("/")} />;
    }
  }

  return <LobbyPage games={gameModules} onLaunch={(gameId) => navigate(`/game/${gameId}`)} />;
}
