(function () {
    "use strict";

    // Keep past assignments. Use stable FS5 owner IDs in either order.
    // Artwork paths are relative to /livescores/. Position the image strip
    // from the right, choose its vertical crop and set the dark overlay (0–1).
    var themes = [
        {
            season: 2026, week: 15,
            owners: [3, 11], // De’Vodgeball and Band of Gay Losers
            title: "The Bloodbath Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/PQ2.png",
            primary: "#600002", secondary: "#0a0700", accent: "#d2141a",
            intensity: 0.8, // Optional body tint (0–1), independent of header overlays.
            card: {
                right: "clamp(24px, 20% - 42px, 46px)", vertical: "68%", overlay: 0.14,
                compactRight: "26%"
            },
            modal: {
                right: "0%", vertical: "68%", overlay: 0.32,
                compactRight: "min(-6%, 30% - 118px)", compactVertical: "calc(100% + 20px)"
            }
        },
        {
            season: 2026, week: 15,
            owners: [9, 10], // Chase Your Dreams and The Jahmyricals
            title: "The Pierogi Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/PQ1.png",
            primary: "#1d1c37", secondary: "#62151a", accent: "#dca35f",
            intensity: 0.92,
            card: {
                right: "clamp(32px, 20% - 38px, 52px)", vertical: "54%", overlay: 0.12,
                compactRight: "28%"
            },
            modal: {
                right: "clamp(0px, 20% - 140px, 68px)", vertical: "54%", overlay: 0.25,
                compactRight: "min(-4%, 40% - 149px)",
                compactVertical: "calc(100% + clamp(19px, 74px - 14vw, 30px))"
            }
        },
        {
            season: 2026, week: 16,
            owners: [1, 10], // Brycen and Matthew
            title: "The R.A.N.D.O.M Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/PS1.png",
            primary: "#482575", secondary: "#160c36", accent: "#b45ae1",
            intensity: 0.96,
            card: {
                right: "clamp(24px, 20% - 42px, 48px)", vertical: "50%", overlay: 0.08,
                compactRight: "26%"
            },
            modal: {
                right: "0%", vertical: "52%", overlay: 0.24,
                compactRight: "-5%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 16,
            owners: [6, 11], // Bailey and Cody
            title: "The Unprotected Sex Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/PS2.png",
            primary: "#13518b", secondary: "#58351e", accent: "#d99a2d",
            intensity: 0.98,
            card: {
                right: "clamp(24px, 20% - 42px, 48px)", vertical: "77%", overlay: 0.24,
                compactRight: "24%"
            },
            modal: {
                right: "0%", vertical: "76%", overlay: 0.38,
                compactRight: "-8%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 16,
            owners: [2, 12], // Will and Max
            title: "Totino's Pizza Roll Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/CS1.png",
            primary: "#9b2e12", secondary: "#44211d", accent: "#ed9a38",
            intensity: 0.98,
            card: {
                right: "clamp(22px, 20% - 42px, 45px)", vertical: "53%", overlay: 0.15,
                compactRight: "25%"
            },
            modal: {
                right: "0%", vertical: "60%", overlay: 0.3,
                compactRight: "-6%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 16,
            owners: [7, 4], // Mike and Jordan
            title: "The Battle of Iwo Jima",
            artwork: "../vault/brackets/artwork/2026/bowls/CS2.png",
            primary: "#505050", secondary: "#242424", accent: "#919191",
            intensity: 1,
            card: {
                right: "clamp(24px, 20% - 42px, 48px)", vertical: "59%", overlay: 0.22,
                compactRight: "25%"
            },
            modal: {
                right: "0%", vertical: "63%", overlay: 0.34,
                compactRight: "-6%", compactVertical: "100%"
            }
        }
    ];

    window.applyFS5MatchupTheme = function (root, surface, season, week, owners) {
        var card = surface === "card";
        // The modal body is reused between matchups. Its title is rebuilt.
        if (!card && root.classList.contains("matchup-palette")) {
            root.classList.remove("matchup-palette");
            ["primary", "secondary", "accent", "intensity"].forEach(function (key) {
                root.style.removeProperty("--match-" + key);
            });
        }
        if (owners.length !== 2 || owners[0] === owners[1]) return;
        var theme = themes.find(function (item) {
            return item.season === season && item.week === week &&
                item.owners.includes(owners[0]) && item.owners.includes(owners[1]);
        });
        if (!theme) return;

        root.classList.add("matchup-palette");
        root.style.setProperty("--match-primary", theme.primary);
        root.style.setProperty("--match-secondary", theme.secondary);
        root.style.setProperty("--match-accent", theme.accent);
        root.style.setProperty("--match-intensity", Math.max(0, Math.min(1, theme.intensity ?? 0.8)));

        var element = card ? root : root.querySelector(".modal-matchup-title");
        var art = theme[surface];
        element.classList.add("matchup-themed");
        var style = element.style;
        style.setProperty("--match-image", 'url("' + theme.artwork + '")');
        style.setProperty("--match-right", art.right);
        style.setProperty("--match-vertical", art.vertical);
        style.setProperty("--match-compact-right", art.compactRight || art.right);
        style.setProperty("--match-compact-vertical", art.compactVertical || art.vertical);
        style.setProperty("--match-overlay", art.overlay);

        var label = element.querySelector(card ? ".matchup-card__head > span" : ".modal-matchup-title__identity > span");
        // The original text sets the line count even on narrow GOTW headers.
        label.dataset.baseTitle = label.textContent;
        label.classList.add("matchup-theme-title");
        var title = document.createElement("span");
        title.textContent = theme.title + (card ? "" : " · Week " + week);
        label.replaceChildren(title);
        if (card) element.setAttribute("aria-label", "Open " + theme.title);
    };
})();
