(function (root, factory) {
    "use strict";

    const resolver = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = resolver;
    } else {
        root.FS5MatchupOverrides = resolver;
    }
}(typeof window === "object" ? window : globalThis, function () {
    "use strict";

    // Stable FS5 owner IDs, keyed by Sleeper user ID.
    const SLEEPER_TO_HISTORICAL_OWNER_IDS = Object.freeze({
        "873396844556914688": 5,
        "994287491060473856": 8,
        "995754366676115456": 1,
        "995758683596402688": 11,
        "995760405496623104": 12,
        "995774054126727168": 2,
        "995776035922739200": 4,
        "996081602834870272": 10,
        "997351128473841664": 6,
        "1386037394611929088": 3,
        "1387603074578681856": 9,
        "1397338882659340288": 7
    });

    // Append one entry per affected season/week. Retain historical entries.
    // { season: 2026, week: 15, remove: [[1, 2]], add: [[1, 3]], byeOwners: [2] }
    const OVERRIDES = [
        // TEMPORARY Week 15 testing only — not canonical FS5 history.
        { season: 2026, week: 15, remove: [[12, 5]], add: [[6, 1]] }
    ];
    const knownOwners = new Set(Object.values(SLEEPER_TO_HISTORICAL_OWNER_IDS));

    function fail(message) {
        throw new Error("FS5 matchup overrides: " + message);
    }

    function validateWeek(season, week) {
        if (!Number.isSafeInteger(season) || season < 1 ||
            !Number.isSafeInteger(week) || week < 1 || week > 18) {
            fail("Invalid season or week.");
        }
    }

    function validateOwner(owner) {
        if (!knownOwners.has(owner)) fail("Unknown FS5 owner ID " + owner + ".");
    }

    function pairKey(owners) {
        return owners.slice().sort((a, b) => a - b).join(":");
    }

    function validatePairs(pairs, action) {
        if (!Array.isArray(pairs)) fail(action + " must be an array of owner pairs.");
        const assigned = new Set();
        pairs.forEach(pair => {
            if (!Array.isArray(pair) || pair.length !== 2) fail(action + " requires exactly two owners per matchup.");
            pair.forEach(owner => {
                validateOwner(owner);
                if (assigned.has(owner)) fail("Duplicate owner " + owner + " in " + action + ".");
                assigned.add(owner);
            });
        });
        return assigned;
    }

    function selectOverride(overrides, season, week) {
        if (!Array.isArray(overrides)) fail("Configuration must be an array.");
        const weeks = new Set();
        let selected = { remove: [], add: [], byeOwners: [] };
        overrides.forEach(entry => {
            if (!entry || typeof entry !== "object" || Array.isArray(entry)) fail("Invalid configuration entry.");
            Object.keys(entry).forEach(field => {
                if (!["season", "week", "remove", "add", "byeOwners"].includes(field)) {
                    fail("Unknown configuration field " + field + ".");
                }
            });
            validateWeek(entry.season, entry.week);
            const key = entry.season + ":" + entry.week;
            if (weeks.has(key)) fail("Duplicate configuration for " + key + ".");
            weeks.add(key);

            const { remove = [], add = [], byeOwners = [] } = entry;
            validatePairs(remove, "remove");
            const addedOwners = validatePairs(add, "add");
            if (!Array.isArray(byeOwners)) fail("byeOwners must be an array.");
            const byes = new Set();
            byeOwners.forEach(owner => {
                validateOwner(owner);
                if (byes.has(owner)) fail("Duplicate bye owner " + owner + ".");
                if (addedOwners.has(owner)) fail("Owner " + owner + " has both a matchup addition and a bye.");
                byes.add(owner);
            });
            const removedPairs = new Set(remove.map(pairKey));
            add.forEach(pair => {
                if (removedPairs.has(pairKey(pair))) fail("The same matchup cannot be added and removed: " + pairKey(pair) + ".");
            });
            if (entry.season === season && entry.week === week) selected = { remove, add, byeOwners };
        });
        return selected;
    }

    function numericId(value, label) {
        if ((typeof value !== "number" && typeof value !== "string") ||
            !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
            fail("Invalid " + label + " " + value + ".");
        }
        return String(Number(value));
    }

    function resolveMatchups({ season, week, rosters, matchups, overrides = OVERRIDES }) {
        validateWeek(season, week);
        const config = selectOverride(overrides, season, week);
        if (!Array.isArray(rosters) || !rosters.length || !Array.isArray(matchups)) {
            fail("Sleeper roster or weekly matchup data is unavailable.");
        }

        const ownersByRoster = new Map();
        const rosterOwners = new Set();
        rosters.forEach(roster => {
            const rosterId = numericId(roster && roster.roster_id, "roster ID");
            const owner = SLEEPER_TO_HISTORICAL_OWNER_IDS[String(roster.owner_id)];
            if (!knownOwners.has(owner)) fail("Unmapped Sleeper owner for roster " + rosterId + ".");
            if (ownersByRoster.has(rosterId) || rosterOwners.has(owner)) fail("Duplicate roster or FS5 owner " + owner + ".");
            ownersByRoster.set(rosterId, owner);
            rosterOwners.add(owner);
        });

        // Keep every weekly row available for manual pairing, including null matchup IDs.
        const rowsByOwner = new Map();
        const groups = new Map();
        matchups.forEach(row => {
            const rosterId = numericId(row && row.roster_id, "weekly roster ID");
            const owner = ownersByRoster.get(rosterId);
            if (owner == null) fail("Missing roster data for weekly roster " + rosterId + ".");
            if (rowsByOwner.has(owner)) fail("Duplicate weekly row for owner " + owner + ".");
            rowsByOwner.set(owner, row);
            if (row.matchup_id == null) return;
            const id = numericId(row.matchup_id, "Sleeper matchup ID");
            if (!groups.has(id)) groups.set(id, []);
            groups.get(id).push(owner);
        });

        const pairs = new Map();
        groups.forEach((owners, id) => {
            if (owners.length > 2) fail("Sleeper matchup " + id + " has more than two owners.");
            if (owners.length === 2) pairs.set(pairKey(owners), owners);
        });

        function requireWeeklyRow(owner) {
            if (!rowsByOwner.has(owner)) fail("Missing weekly roster data for owner " + owner + ".");
        }

        config.remove.forEach(pair => {
            pair.forEach(requireWeeklyRow);
            const key = pairKey(pair);
            if (!pairs.delete(key)) fail("Cannot remove an absent Sleeper matchup: " + key + ".");
        });

        const byes = new Set(config.byeOwners);
        byes.forEach(owner => {
            if (!rosterOwners.has(owner)) fail("Missing roster data for bye owner " + owner + ".");
        });
        pairs.forEach((owners, key) => {
            if (owners.some(owner => byes.has(owner))) pairs.delete(key);
        });

        const pairedOwners = new Set(Array.from(pairs.values()).flat());
        const resolved = matchups.filter(row => pairedOwners.has(ownersByRoster.get(numericId(row.roster_id, "weekly roster ID"))));

        config.add.forEach(pair => {
            const owners = pair.slice().sort((a, b) => a - b);
            owners.forEach(owner => {
                requireWeeklyRow(owner);
                if (pairedOwners.has(owner)) fail("Owner " + owner + " already has a matchup; remove that pair first.");
                if (!Array.isArray(rowsByOwner.get(owner).starters)) fail("Missing weekly starters for owner " + owner + ".");
                pairedOwners.add(owner);
            });
            // Sleeper IDs are positive integers. The FS5 namespace is disjoint,
            // and the sorted owner pair makes the ID stable across refreshes.
            const matchupId = "fs5:" + season + ":" + week + ":" + pairKey(owners);
            owners.forEach(owner => {
                resolved.push({ ...rowsByOwner.get(owner), matchup_id: matchupId });
            });
        });

        return resolved;
    }

    return Object.freeze({ resolveMatchups, SLEEPER_TO_HISTORICAL_OWNER_IDS });
}));
