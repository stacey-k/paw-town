"use strict";
/* Start Paw Town. Until the learning workstream ports missions and arcade into public/js/learn and
   public/js/arcade, the old game is reachable from the hub tile below (it keeps its own coins). */
PT.tile({ id: "classic", label: "Missions and games", icon: "📚", screen: "classic", order: 90 });
PT.screen("classic", () => "", () => { const hot = window.claude && window.claude.hot; start((hot && hot.data) || {}); });
PT.start();
