(function () {
    "use strict";

    // Manual event configuration. Use the season of the configured FS5 Sleeper league.
    var EVENT = {
        enabled: true, // false hides the entire feature and stops event data loads.
        season: 2026,
        week: 15, // Week 15 test. Change to 17 for the official event.
        // Sleeper ID (team code for DEF) and fixed FS5 team name as of 2026-12-17.
        // Update both fields together. An empty id means pending.
        // FLEX accepts RB, WR or TE. Use each player once across all divisions.
        starters: {
            "Smokey Road": {
                QB: { id: "6804", fantasyTeam: "De’Vodgeball" },
                RB1: { id: "4034", fantasyTeam: "The McCatheters" },
                RB2: { id: "8138", fantasyTeam: "The Jaxon FS5" },
                WR1: { id: "6794", fantasyTeam: "De’Vodgeball" },
                WR2: { id: "8167", fantasyTeam: "The McCatheters" },
                TE: { id: "10859", fantasyTeam: "The Jaxon FS5" },
                FLEX: { id: "9488", fantasyTeam: "The Jaxon FS5" },
                K: { id: "3451", fantasyTeam: "RIP King Tet" },
                DEF: { id: "CLE", fantasyTeam: "RIP King Tet" }
            },
            "Evans": {
                QB: { id: "9228", fantasyTeam: "Band of Gay Losers" },
                RB1: { id: "9509", fantasyTeam: "Band of Gay Losers" },
                RB2: { id: "6813", fantasyTeam: "The Jahmyricals" },
                WR1: { id: "7569", fantasyTeam: "The Jahmyricals" },
                WR2: { id: "7547", fantasyTeam: "The Draft Tankers" },
                TE: { id: "5844", fantasyTeam: "CPAs" },
                FLEX: { id: "5846", fantasyTeam: "CPAs" },
                K: { id: "6083", fantasyTeam: "CPAs" },
                DEF: { id: "SF", fantasyTeam: "The Jahmyricals" }
            },
            "Madras": {
                QB: { id: "6770", fantasyTeam: "Chase Your Dreams" },
                RB1: { id: "8155", fantasyTeam: "Chase Your Dreams" },
                RB2: { id: "12474", fantasyTeam: "Marietta Micro Hawgs" },
                WR1: { id: "5947", fantasyTeam: "Armory Road Trucks" },
                WR2: { id: "9500", fantasyTeam: "Armory Road Trucks" },
                TE: { id: "1466", fantasyTeam: "One last draft" },
                FLEX: { id: "9756", fantasyTeam: "Chase Your Dreams" },
                K: { id: "1433", fantasyTeam: "Armory Road Trucks" },
                DEF: { id: "TB", fantasyTeam: "One last draft" }
            }
        }
    };

    var positions = ["QB", "RB1", "RB2", "WR1", "WR2", "TE", "FLEX", "K", "DEF"];
    var divisions = [
        { name: "Smokey Road", logo: "../divisions/artwork/smokey-road.png", accent: "#ef6c18" },
        { name: "Evans", logo: "../divisions/artwork/evans.png", accent: "#d7b866" },
        { name: "Madras", logo: "../divisions/artwork/madras.png", accent: "#df3333" }
    ];

    function assignments() {
        var counts = new Map();
        var teams = divisions.map(function (team) {
            var slots = positions.map(function (slot) {
                var assignment = EVENT.starters[team.name][slot] || {};
                var raw = assignment.id;
                var id = raw == null ? "" : String(raw).trim().toUpperCase();
                if (id) counts.set(id, (counts.get(id) || 0) + 1);
                return { slot: slot, id: id, fantasyTeam: assignment.fantasyTeam };
            });
            return Object.assign({}, team, { slots: slots });
        });
        teams.forEach(function (team) {
            team.slots.forEach(function (item) {
                if (!item.id) return;
                if (!/^[A-Z0-9_-]{1,32}$/.test(item.id)) item.error = "Invalid ID";
                else if (counts.get(item.id) > 1) item.error = "Duplicate ID";
            });
        });
        return teams;
    }

    function validate(item, players) {
        if (item.error) return item.error;
        if (!players) return "Player data unavailable";
        var player = players[item.id];
        if (!player || (player.player_id != null && String(player.player_id) !== item.id)) return "Unknown ID";
        var eligible = item.slot === "FLEX" ? ["RB", "WR", "TE"] : [item.slot.replace(/\d$/, "")];
        var actual = Array.isArray(player.fantasy_positions) ? player.fantasy_positions.slice() : [];
        if (player.position) actual.push(player.position);
        return actual.some(function (pos) { return eligible.includes(String(pos).toUpperCase()); }) ?
            "" : "Ineligible position";
    }

    function numeric(value) {
        if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return null;
        return Number.isFinite(Number(value)) ? Number(value) : null;
    }

    // Require evidence of a scored statistic. Empty records and unrelated metadata
    // must never become 0 via Number(null) or the regular display fallback.
    function fromStats(stats, scoring, calculate) {
        if (!stats || !scoring) return null;
        var matched = false;
        var values = {};
        for (var key of Object.keys(scoring)) {
            if (!Object.prototype.hasOwnProperty.call(stats, key) || !numeric(scoring[key])) continue;
            var value = numeric(stats[key]);
            if (value == null) return null;
            values[key] = value;
            matched = true;
        }
        return matched ? numeric(calculate(values, scoring)) : null;
    }

    function matchupPoints(matchups) {
        var points = new Map();
        if (Array.isArray(matchups)) matchups.forEach(function (team) {
            var scores = team && team.players_points;
            if (!scores) return;
            Object.keys(scores).forEach(function (id) {
                var score = numeric(scores[id]);
                // Keep a malformed entry distinct from an omitted player.
                if (score != null || !points.has(id)) points.set(id, score);
            });
        });
        return points;
    }

    function starterPoints(id, game, data, live) {
        if (data.points.get(id) != null) return data.points.get(id);
        if (data.stats && Object.prototype.hasOwnProperty.call(data.stats, id)) {
            return fromStats(data.stats[id], data.scoring, live.directFantasyPoints);
        }

        // Sleeper omits free agents from matchup scores. Only an upcoming game
        // explains an absent stat line safely. Never carry this zero past kickoff.
        if (data.feedsReady && !data.points.has(id) && game && game.status === "pre_game" &&
            Number(game.week) === EVENT.week && Date.parse(game.start_time) > Date.now()) {
            return 0;
        }
        return null;
    }

    function append(parent, tag, className, text) {
        var element = document.createElement(tag);
        if (className) element.className = className;
        if (text != null) element.textContent = text;
        parent.appendChild(element);
        return element;
    }

    function createDivision(team, teams, bar, labels) {
        var panel = append(teams, "section", "pro-bowl-team matchup-card");
        panel.style.setProperty("--pro-bowl-accent", team.accent);
        var header = append(panel, "div", "pro-bowl-team__head matchup-team");
        header.dataset.division = team.name;
        var identity = append(header, "div", "team-identity");
        var logo = append(identity, "img", "team-avatar");
        logo.src = team.logo;
        logo.alt = "";
        var details = append(identity, "div");
        append(details, "h3", "", team.name);
        var time = append(details, "div", "playing-time-wrap");
        time.title = "Estimated available playing time remaining for starters";
        var timeLabel = append(time, "div", "playing-time-label", "Available Playing Time ");
        var timeValue = append(timeLabel, "strong");
        var track = append(time, "div", "playing-time-track");
        var fill = append(track, "div", "playing-time-fill");
        var summary = append(details, "span", "pro-bowl-status");
        var box = append(header, "div", "score-box");
        var score = append(box, "strong");
        var projection = append(box, "small", "score-projection");
        var badge = append(header, "strong", "pro-bowl-leader-badge");

        var segment = append(bar, "span");
        segment.style.backgroundColor = team.accent;
        var label = append(labels, "div");
        append(label, "b", "", team.name);
        return {
            team: team, summary: summary, header: header, score: score, badge: badge,
            projection: projection, timeValue: timeValue, track: track, fill: fill,
            segment: segment, chance: append(label, "span")
        };
    }

    // Mirror regular matchup time estimates using the event's merged games only.
    function playingTime(game, status, now) {
        if (status === "complete") return 0;
        if (status === "pre_game") return 100;
        if (status !== "in_game") return null;
        var kickoff = Date.parse(game.start_time);
        if (!Number.isFinite(kickoff)) return 50;
        var duration = 195 * 60 * 1000;
        return Math.max(0, Math.min(100, (1 - (now - kickoff) / duration) * 100));
    }

    function updateDivision(row, data, live, views) {
        row.entries = [];
        var remaining = 0, projected = true, times = [];
        var total = 0, assigned = 0, valid = 0, missing = false;
        row.team.slots.forEach(function (item) {
            var id = item.id;
            var slot = item.slot.replace(/(\d)$/, " $1");
            if (id) assigned++;
            var error = id && (item.error || (data ? validate(item, data.players) : "Loading"));
            if (!id || error) {
                row.entries.push({ slot: slot, message: id ? error + " · " + id : "Player selection pending",
                    status: !id ? "PENDING" : !data && !item.error ? "…" : "EXCLUDED" });
                return;
            }

            valid++;
            var player = data.players[id];
            var game = live.scheduleGameForTeam(player.team, EVENT.week, data);
            var points = starterPoints(id, game, data, live);
            if (points == null) missing = true;
            else total += points;
            var view = {
                player: player, slot: item.slot, week: EVENT.week, points: points,
                projection: fromStats(data.projections[id], data.scoring, live.directFantasyPoints),
                gameInfo: live.describePlayerGame(player, game)
            };
            var status = live.gameStatus(game);
            var time = playingTime(game, status, data.now);
            if (time != null) times.push(time);
            // Completed starters contribute only their actual points.
            if (status !== "complete") {
                if (view.projection == null || points == null) projected = false;
                else remaining += Math.max(0, view.projection - points);
            }
            views.set(id, view);
            row.entries.push({ id: id, view: view, fantasyTeam: item.fantasyTeam,
                division: row.team.name, gameStatus: status,
                // An elapsed-time fallback alone cannot settle the event.
                time: status === "complete" && live.gameStatus({ status: game.status }) !== "complete" ? null : time });
        });
        var notes = [];
        if (assigned > valid) notes.push(data ? (assigned - valid) + " excluded" : "Loading");
        if (missing) notes.push("Score unavailable");
        row.summary.textContent = notes.join(" · ");
        var pct = times.length ? Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length) : null;
        row.timeValue.textContent = pct == null ? "—" : pct + "%";
        row.track.hidden = pct == null;
        row.fill.style.width = (pct || 0) + "%";
        row.projection.textContent = "Live proj. " +
            (valid && !missing && projected ? live.formatScore(total + remaining) : "—");
        // Partial lineups are allowed. An unknown score on a valid starter
        // makes the total unavailable, never a misleading partial score.
        return !valid || missing ? null : Number(live.formatScore(total));
    }

    function divisionForecast(row, score) {
        if (!Number.isFinite(score)) return null;
        var mean = score, exposure = 0, time = 0;
        for (var entry of row.entries) {
            if (!entry.view || entry.time == null) return null;
            if (entry.gameStatus === "complete") continue;
            var projection = entry.view.projection;
            if (!Number.isFinite(projection)) return null;
            // Keep a little uncertainty in overtime until the feed confirms final.
            var fraction = Math.max(0.01, entry.time / 100);
            var unscored = Math.max(0, projection - entry.view.points);
            mean += Math.min(unscored, Math.max(0, projection) * fraction);
            exposure += Math.abs(projection) * Math.sqrt(fraction);
            time += fraction;
        }
        // Match the regular pregame spread. Variance decays with playing time
        // even for a starter who has already exceeded their projection.
        var sd = Math.max(3 * Math.sqrt(time / row.entries.length), 0.28 * exposure);
        return { mean: mean, variance: sd * sd };
    }

    // Same normal CDF approximation as the regular matchup's private erf().
    function normalCdf(z) {
        var x = Math.abs(z) / Math.SQRT2;
        var t = 1 / (1 + 0.3275911 * x);
        var tail = 0.5 * Math.exp(-x * x) * t * (0.254829592 + t *
            (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
        return z === 0 ? 0.5 : z < 0 ? tail : 1 - tail;
    }

    // Both margins A-B and A-C contain A, so their covariance is Var(A).
    // Integrate the bivariate normal CDF over correlation (rho = sin(theta))
    // using fixed Simpson steps. No sampling noise or independent pairwise bets.
    function beatsBoth(a, b, c) {
        var ab = Math.sqrt(a.variance + b.variance);
        var ac = Math.sqrt(a.variance + c.variance);
        var x = (a.mean - b.mean) / ab, y = (a.mean - c.mean) / ac;
        var steps = 64;
        var step = Math.asin(Math.min(1, a.variance / (ab * ac))) / steps;
        var sum = 0;
        for (var i = 0; i <= steps; i++) {
            var angle = step * i;
            var z = (y - x * Math.sin(angle)) / Math.cos(angle);
            var weight = i === 0 || i === steps ? 1 : i % 2 ? 4 : 2;
            sum += weight * Math.exp(-0.5 * (x * x + z * z));
        }
        return normalCdf(x) * normalCdf(y) + step * sum / (6 * Math.PI);
    }

    function winProbabilities(rows, scores) {
        var teams = rows.map(function (row, i) { return divisionForecast(row, scores[i]); });
        if (teams.includes(null)) return null;
        var active = teams.filter(function (team) { return team.variance > 0; });
        if (active.length <= 1) {
            // Fixed leaders split the chance that the last live division falls short.
            // With no games left this is an exact comparison of actual totals.
            var fixed = teams.filter(function (team) { return !team.variance; });
            var best = Math.max(...fixed.map(function (team) { return team.mean; }));
            var leaders = fixed.filter(function (team) { return team.mean === best; });
            var last = active[0];
            var win = last ? normalCdf((last.mean - best) / Math.sqrt(last.variance)) : 0;
            var shares = teams.map(function (team) {
                if (team === last) return win;
                return leaders.includes(team) ? (1 - win) / leaders.length : 0;
            });
            return { shares: shares, final: !last, tied: !last && leaders.length > 1 };
        }
        var odds = teams.map(function (team, i) {
            return beatsBoth(team, teams[(i + 1) % 3], teams[(i + 2) % 3]);
        });
        var total = odds.reduce(function (a, b) { return a + b; }, 0);
        return { shares: odds.map(function (p) { return p / total; }), final: false, tied: false };
    }

    // Apportion 1,000 tenths of a percent. Equal remainders use display
    // order only, never for standings, bar widths or player eligibility.
    function probabilityLabels(shares) {
        var exact = shares.map(function (share) { return share * 1000; });
        var units = exact.map(Math.floor);
        var left = 1000 - units.reduce(function (sum, value) { return sum + value; }, 0);
        var order = exact.map(function (_, i) { return i; });
        order.sort(function (a, b) {
            return (exact[b] - units[b]) - (exact[a] - units[a]) || a - b;
        });
        for (var i = 0; i < left; i++) units[order[i]]++;
        return units.map(function (value) { return (value / 10).toFixed(1) + "%"; });
    }

    function createMvp(card, live) {
        var status = card.querySelector(".pro-bowl-mvp__title span");
        var result = card.querySelector(".pro-bowl-mvp__result");
        var next = card.querySelector(".pro-bowl-mvp__next");
        var leaders = [], selected, final;

        function show(index) {
            var entry = leaders[index];
            selected = entry.id;
            next.hidden = leaders.length === 1;
            status.textContent = (final ? "Final" : "Live") +
                (next.hidden ? "" : " · Tied " + (index + 1) + "/" + leaders.length);

            // Keep the shared headshot, name and event-week detail handler.
            var button = live.renderPlayer(entry.id, true, true, entry.view);
            button.className = "pro-bowl-mvp__player";
            button.dataset.eventPlayer = entry.id;
            var name = button.querySelector(".player-main strong");
            var info = document.createElement("span");
            info.appendChild(name);
            append(info, "small", "", [entry.division, entry.fantasyTeam].filter(Boolean).join(" · "));
            button.replaceChildren(button.querySelector("img"), info);
            append(button, "b", "", live.formatScore(entry.view.points));
            button.removeAttribute("aria-label");
            button.setAttribute("aria-haspopup", "dialog");
            button.title = name.textContent.trim() + " · " + info.lastChild.textContent;
            var focused = result.contains(document.activeElement) || (next.hidden && next === document.activeElement);
            result.replaceChildren(button);
            if (focused) button.focus({ preventScroll: true });
        }

        next.addEventListener("click", function () {
            var index = leaders.findIndex(function (entry) { return entry.id === selected; });
            show((index + 1) % leaders.length);
        });

        return function update(rows, leadingRows, isFinal) {
            var starters = rows.flatMap(function (row) { return row.entries; });
            // Upcoming starters have placeholder zeroes, not performances.
            var started = leadingRows.flatMap(function (row) { return row.entries; }).filter(function (entry) {
                return entry.gameStatus === "in_game" || entry.gameStatus === "complete";
            });
            var pregame = starters.length && starters.every(function (entry) { return entry.gameStatus === "pre_game"; });
            if (!started.length || starters.some(function (entry) { return entry.time == null || entry.view.points == null; })) {
                next.hidden = true;
                status.textContent = "";
                result.textContent = pregame ? "Awaiting kickoff." : "Scores unavailable.";
                return;
            }
            final = isFinal;
            var high = Math.max(...started.map(function (entry) { return entry.view.points; }));
            leaders = started.filter(function (entry) { return entry.view.points === high; });
            show(Math.max(0, leaders.findIndex(function (entry) { return entry.id === selected; })));
        };
    }

    function createMatchupDialog(card, rows, live) {
        var trigger = card.querySelector("#pro-bowl-hint");
        var modal = document.getElementById("pro-bowl-modal");
        var panel = modal.querySelector(".fs5-modal__panel");
        var close = document.getElementById("pro-bowl-modal-close");
        var playerModal = document.getElementById("player-modal");
        var summaries = modal.querySelector(".pro-bowl-modal-summaries");
        var lineups = modal.querySelector(".modal-lineups");
        var race = modal.querySelector(".pro-bowl-modal-race");
        var returnPlayer;
        var intro = card.querySelector(".pro-bowl-card__intro").cloneNode(true);
        intro.querySelector("h2").id = "pro-bowl-modal-title";
        close.after(intro);

        function focusPlayer(id) {
            var button = id && lineups.querySelector('[data-event-player="' + id + '"]');
            (button || close).focus({ preventScroll: true });
        }

        function renderColumn(row) {
            var column = append(lineups, "section", "modal-team-column");
            column.setAttribute("aria-label", row.team.name);
            column.style.setProperty("--pro-bowl-accent", row.team.accent);
            append(column, "h4", "", row.team.name);
            row.entries.forEach(function (entry) {
                if (!entry.view) {
                    var slot = append(column, "div", "pro-bowl-pending-slot");
                    append(slot, "b", "", entry.slot);
                    append(slot, "span", "", entry.message);
                    append(slot, "strong", "", entry.status);
                    return;
                }
                var player = live.renderPlayer(entry.id, true, true, entry.view);
                player.dataset.eventPlayer = entry.id;
                if (entry.fantasyTeam) {
                    append(player.querySelector(".player-main small"), "span", "pro-bowl-affiliation", " · " + entry.fantasyTeam);
                }
                column.appendChild(player);
            });
        }

        // Mirror the card's already-computed summaries and percentages, never its artwork.
        function update() {
            if (modal.hidden) return;
            var top = panel.scrollTop;
            var focused = lineups.contains(document.activeElement) && document.activeElement.dataset.eventPlayer;
            var estimate = card.querySelector(".pro-bowl-score-race").cloneNode(true);
            estimate.removeAttribute("id");
            race.replaceChildren(estimate);
            summaries.replaceChildren();
            lineups.replaceChildren();
            rows.forEach(function (row) {
                var summary = row.header.cloneNode(true);
                var badge = summary.querySelector(".pro-bowl-leader-badge");
                if (summary.classList.contains("is-pro-bowl-champion")) {
                    summary.querySelector(".team-identity > div").appendChild(badge);
                } else badge.remove();
                summary.style.setProperty("--pro-bowl-accent", row.team.accent);
                summaries.appendChild(summary);
                renderColumn(row);
            });
            if (focused) focusPlayer(focused);
            panel.scrollTop = top;
        }

        function open() {
            if (!modal.hidden || card.hidden) return;
            modal.hidden = false;
            document.body.classList.add("modal-open");
            update();
            panel.scrollTop = 0;
            close.focus({ preventScroll: true });
        }

        function dismiss() {
            if (modal.hidden) {
                if (playerModal.hidden || !playerModal.dataset.eventPlayer) return false;
                playerModal.hidden = true;
                document.body.classList.remove("modal-open");
                (card.querySelector(".pro-bowl-mvp__player") || trigger).focus({ preventScroll: true });
                return true;
            }
            if (!playerModal.hidden) {
                playerModal.hidden = true;
                modal.inert = false;
                focusPlayer(returnPlayer);
                return true;
            }
            modal.hidden = true;
            lineups.replaceChildren();
            document.body.classList.remove("modal-open");
            trigger.focus({ preventScroll: true });
            return true;
        }

        card.addEventListener("click", function (event) {
            if (!event.target.closest(".pro-bowl-mvp button")) open();
        });
        trigger.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                open();
            }
        });
        lineups.addEventListener("click", function (event) {
            var player = event.target.closest("[data-event-player]");
            if (player && !playerModal.hidden) {
                returnPlayer = player.dataset.eventPlayer;
                modal.inert = true;
            }
        });
        function trapTab(event) {
            if (event.key !== "Tab" || (modal.hidden && !playerModal.dataset.eventPlayer)) return;
            var dialog = playerModal.hidden ? modal : playerModal;
            var controls = dialog.querySelectorAll("button:not(:disabled), a[href]");
            var first = controls[0], last = controls[controls.length - 1];
            if (event.target === (event.shiftKey ? first : last)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            }
        }
        modal.addEventListener("keydown", trapTab);
        playerModal.addEventListener("keydown", trapTab);
        return { update: update, dismiss: dismiss };
    }

    function pulse(element, className) {
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
    }

    window.createFS5ProBowl = function (live) {
        var card = document.getElementById("pro-bowl-card");
        var teams = document.getElementById("pro-bowl-teams");
        if (!card || !teams || !EVENT.enabled) return null;
        if (EVENT.season !== live.season || !Number.isInteger(EVENT.week) || EVENT.week < 1 || EVENT.week > 17) {
            throw new Error("Pro Bowl event does not match the configured FS5 league season or week range.");
        }

        var bar = card.querySelector(".pro-bowl-score-race__bar");
        var labels = card.querySelector(".pro-bowl-score-race__labels");
        var playerIds = [];
        var rows = assignments().map(function (team) {
            team.slots.forEach(function (item) {
                if (item.id && !item.error) playerIds.push(item.id);
            });
            return createDivision(team, teams, bar, labels);
        });

        var matchup = createMatchupDialog(card, rows, live);
        var updateMvp = createMvp(card, live);

        function render(data) {
            var views = new Map();
            var scores = rows.map(function (row) { return updateDivision(row, data, live, views); });
            live.refreshModal(views);
            var ready = scores.every(Number.isFinite);
            var high = ready ? Math.max.apply(null, scores) : null;
            var leadingRows = rows.filter(function (_, i) { return ready && scores[i] === high; });
            var tied = leadingRows.length > 1;
            var result = winProbabilities(rows, scores);
            var isFinal = !!(result && result.final);
            var chances = result && probabilityLabels(result.shares);
            rows.forEach(function (row, index) {
                var score = scores[index];
                var percent = result && result.shares[index] * 100;
                var chance = chances && chances[index];
                var leading = leadingRows.includes(row);
                var champion = isFinal && leading;
                if (champion && tied) chance = "Tie " + chance;
                row.score.textContent = score == null ? "—" : live.formatScore(score);
                row.header.classList.toggle("is-pro-bowl-champion", champion);
                row.badge.hidden = !leading;
                row.badge.textContent = champion ? "🏆 PRO BOWL CHAMPION" : tied ? "TIED" : "LEADING";
                row.badge.setAttribute("aria-label", champion ? "Pro Bowl champion" : tied ? "Tied for the lead" : "Leads the Pro Bowl");
                row.segment.hidden = !percent;
                row.segment.style.width = (percent || 0) + "%";
                row.segment.title = row.team.name + ": " + (chance || "Pending");
                row.chance.textContent = chance || "Pending";
                row.chance.setAttribute("aria-label", row.team.name + " win probability " + (chance || "pending"));
                if (row.lastScore != null && score != null && score > row.lastScore) {
                    pulse(row.score, "is-score-pop");
                    pulse(row.segment, "is-score-pop");
                }
                if (chance && row.lastChance != null && chance !== row.lastChance) pulse(row.chance, "is-odds-pop");
                row.lastScore = score;
                row.lastChance = chance;
            });
            matchup.update();
            updateMvp(rows, leadingRows, isFinal);
        }

        var pending = null;
        var lastRefresh = null;
        var inGame = false;
        var players;
        var playersAt = 0;

        function optional(request) {
            return request.catch(function () { return null; });
        }

        async function load(feeds, regular, currentWeek) {
            var now = Date.now();
            var cached = players && now - playersAt < live.metadataMs;
            var catalog = cached ? players :
                optional(regular ? regular.players() : live.fetchPlayers(playerIds, EVENT.week === currentWeek));
            var projected = optional(feeds.projections());
            var games = optional(feeds.games);
            var matchups = await optional(feeds.matchups);
            var points = matchupPoints(matchups);
            var needsStats = playerIds.some(function (id) { return points.get(id) == null; });
            var stats = needsStats ? optional(feeds.stats()) : null;
            var results = await Promise.all([catalog, projected, games, stats]);
            if (pending !== feeds) return;

            if (!cached) playersAt = now;
            players = results[0];
            var nflGames = Array.isArray(results[2]) ? results[2].filter(function (game) {
                return game && (game.week == null || Number(game.week) === EVENT.week);
            }) : [];
            var schedule = live.getSchedule().filter(function (game) {
                return game && Number(game.week) === EVENT.week;
            });
            inGame = nflGames.concat(schedule).some(function (game) { return live.gameStatus(game) === "in_game"; });
            render({
                now: Date.now(), players: players, points: points, stats: results[3], projections: results[1] || {},
                feedsReady: Array.isArray(matchups) && matchups.length > 0 &&
                    results[3] != null && typeof results[3] === "object" && !Array.isArray(results[3]),
                scoring: live.getScoring(), schedule: schedule, nflGames: nflGames, gameCache: new Map()
            });
        }

        // The regular page supplies the clock, never the selected week's normalized state.
        // Only one event request can own a refresh. Changing the selector cannot cancel it.
        function refresh(reason, regular, currentWeek) {
            if (pending || !playerIds.length || document.visibilityState !== "visible") return;
            var matching = regular && regular.week === EVENT.week;
            if (!matching && reason !== "manual" && lastRefresh != null) {
                if (currentWeek !== EVENT.week && !inGame) return;
                if (Date.now() - lastRefresh < (inGame ? live.liveMs : live.idleMs)) return;
            }
            var feeds = matching ? regular : live.createWeekFeeds(EVENT.week);
            pending = feeds;
            load(feeds, regular, currentWeek).catch(live.onError).finally(function () {
                if (pending === feeds) {
                    pending = null;
                    lastRefresh = Date.now();
                }
            });
        }

        render(playerIds.length ? null : {});
        card.hidden = false;
        return {
            playerIds: playerIds,
            week: EVENT.week,
            activeFeeds: function (week) { return week === EVENT.week ? pending : null; },
            refresh: refresh,
            dismiss: matchup.dismiss
        };
    };
})();
