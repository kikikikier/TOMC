(function initVoteStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCVoteState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createVoteStateModule() {
  function normalizeId(value) {
    return String(value || "").trim();
  }

  function normalizeVoters(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const voters = [];
    value.forEach((item) => {
      if (typeof item !== "string") return;
      const id = normalizeId(item);
      if (!id || seen.has(id)) return;
      seen.add(id);
      voters.push(id);
    });
    return voters;
  }

  function cloneVotes(votes) {
    const next = {};
    Object.entries(votes || {}).forEach(([projectKey, projectVotes]) => {
      if (!projectKey || !projectVotes || typeof projectVotes !== "object" || Array.isArray(projectVotes)) return;
      const cleanProjectVotes = {};
      Object.entries(projectVotes).forEach(([objectId, voters]) => {
        const cleanVoters = normalizeVoters(voters);
        if (objectId && cleanVoters.length) cleanProjectVotes[objectId] = cleanVoters;
      });
      if (Object.keys(cleanProjectVotes).length) next[projectKey] = cleanProjectVotes;
    });
    return next;
  }

  function createVoteState(options = {}) {
    let votingMode = Boolean(options.votingMode);
    let votes = cloneVotes(options.initialVotes);

    function readVotes() {
      return cloneVotes(votes);
    }

    function read() {
      return {
        votingMode,
        votes: readVotes(),
      };
    }

    function isVotingMode() {
      return votingMode;
    }

    function setMode(enabled) {
      votingMode = Boolean(enabled);
      return read();
    }

    function toggleMode() {
      votingMode = !votingMode;
      return read();
    }

    function projectVotes(projectKey) {
      const key = normalizeId(projectKey) || "local";
      if (!votes[key] || typeof votes[key] !== "object" || Array.isArray(votes[key])) votes[key] = {};
      votes[key] = cloneVotes({ [key]: votes[key] })[key] || {};
      return { ...votes[key] };
    }

    function votersForObject(projectKey, objectId) {
      const key = normalizeId(projectKey) || "local";
      const id = normalizeId(objectId);
      if (!id) return [];
      return normalizeVoters(projectVotes(key)[id]);
    }

    function voteCountForObject(projectKey, objectId) {
      return votersForObject(projectKey, objectId).length;
    }

    function userHasVotedForObject(projectKey, objectId, voterId) {
      const voter = normalizeId(voterId);
      return Boolean(voter && votersForObject(projectKey, objectId).includes(voter));
    }

    function toggleObjectVote(input = {}) {
      const projectKey = normalizeId(input.projectKey) || "local";
      const objectId = normalizeId(input.objectId);
      const voterId = normalizeId(input.voterId);
      if (!objectId || !voterId) {
        return {
          changed: false,
          voted: false,
          count: 0,
          voters: [],
          votes: readVotes(),
        };
      }
      const project = projectVotes(projectKey);
      const current = normalizeVoters(project[objectId]);
      const hasVote = current.includes(voterId);
      const next = hasVote ? current.filter((id) => id !== voterId) : [...current, voterId];
      if (!votes[projectKey]) votes[projectKey] = {};
      if (next.length) votes[projectKey][objectId] = next;
      else delete votes[projectKey][objectId];
      if (!Object.keys(votes[projectKey]).length) delete votes[projectKey];
      return {
        changed: true,
        voted: !hasVote,
        count: next.length,
        voters: [...next],
        votes: readVotes(),
      };
    }

    return {
      read,
      readVotes,
      isVotingMode,
      setMode,
      toggleMode,
      projectVotes,
      votersForObject,
      voteCountForObject,
      userHasVotedForObject,
      toggleObjectVote,
    };
  }

  return {
    createVoteState,
    cloneVotes,
  };
});
