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
        },
        {
            season: 2026, week: 17,
            owners: [11, 1], // Cody and Brycen
            title: "The City of Homes Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/F1.png",
            primary: "#665019", secondary: "#392630", accent: "#e5a749",
            intensity: 0.98,
            card: {
                right: "clamp(20px, 19% - 35px, 48px)", vertical: "57%", overlay: 0.19,
                compactRight: "26%"
            },
            modal: {
                right: "0%", vertical: "57%", overlay: 0.31,
                compactRight: "-6%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 17,
            owners: [10, 6], // Matthew and Bailey
            title: "The Bronze Chair Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/F3.png",
            primary: "#76401e", secondary: "#321b23", accent: "#c28346",
            intensity: 0.98,
            card: {
                right: "clamp(20px, 19% - 35px, 46px)", vertical: "55%", overlay: 0.14,
                compactRight: "25%"
            },
            modal: {
                right: "0%", vertical: "58%", overlay: 0.27,
                compactRight: "-7%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 17,
            owners: [3, 9], // David and Ethan
            title: "The Crosby Studios Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/F5.png",
            primary: "#1b3a59", secondary: "#4c2531", accent: "#ed9c67",
            intensity: 0.97,
            card: {
                right: "clamp(24px, 20% - 42px, 48px)", vertical: "48%", overlay: 0.16,
                compactRight: "26%"
            },
            modal: {
                right: "0%", vertical: "50%", overlay: 0.3,
                compactRight: "-6%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 17,
            owners: [12, 4], // Max and Jordan
            title: "The Brycen Buchanan Whinery Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/F7.png",
            primary: "#5c302b", secondary: "#242433", accent: "#c18348",
            intensity: 0.97,
            card: {
                right: "clamp(10px, 14% - 28px, 36px)", vertical: "66%", overlay: 0.14,
                compactRight: "24%"
            },
            modal: {
                right: "0%", vertical: "67%", overlay: 0.16,
                compactRight: "-7%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 17,
            owners: [2, 7], // Will and Mike
            title: "The Cody LeeGBTQ Trans Hawg Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/F9.png",
            primary: "#702356", secondary: "#133952", accent: "#ef6bac",
            intensity: 1,
            card: {
                right: "clamp(10px, 14% - 28px, 36px)", vertical: "63%", overlay: 0.23,
                compactRight: "24%"
            },
            modal: {
                right: "0%", vertical: "65%", overlay: 0.26,
                compactRight: "-6%", compactVertical: "100%"
            }
        },
        {
            season: 2026, week: 17,
            owners: [5, 8], // Chris and Keith
            title: "The MR Memorial Bowl",
            artwork: "../vault/brackets/artwork/2026/bowls/F11.png",
            primary: "#79351f", secondary: "#2a1b26", accent: "#e89444",
            intensity: 0.98,
            card: {
                right: "clamp(22px, 20% - 42px, 48px)", vertical: "71%", overlay: 0.12,
                compactRight: "25%"
            },
            modal: {
                right: "0%", vertical: "71%", overlay: 0.24,
                compactRight: "-7%", compactVertical: "100%"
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
