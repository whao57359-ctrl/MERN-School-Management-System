const {
    TRANSITION_PUBLIC_API_STATUSES,
    TRANSITION_PUBLIC_API_POLICY,
    findTransitionPublicApiPolicy,
} = require('../security/transitionPublicApiPolicy.js');

const TRANSITION_GATE_ENV = 'TRANSITION_PUBLIC_API_GATE';
const BLOCKED_TRANSITION_MESSAGE = '该功能正在进行安全迁移，当前暂不可用。';

const getTransitionPublicApiGateEnabled = (env = process.env) => {
    if (!Object.prototype.hasOwnProperty.call(env, TRANSITION_GATE_ENV)) return false;
    if (env[TRANSITION_GATE_ENV] === 'true') return true;
    throw new Error(`${TRANSITION_GATE_ENV} must be exactly true when set`);
};

const createTransitionPublicApiGate = ({ env = process.env, policy = TRANSITION_PUBLIC_API_POLICY } = {}) => {
    const enabled = getTransitionPublicApiGateEnabled(env);
    return (req, res, next) => {
        if (!enabled) return next();
        const entry = findTransitionPublicApiPolicy(req.method, req.path, policy);
        if (!entry || entry.status === TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION) {
            return res.status(503).json({ message: BLOCKED_TRANSITION_MESSAGE });
        }
        return next();
    };
};

module.exports = {
    BLOCKED_TRANSITION_MESSAGE,
    TRANSITION_GATE_ENV,
    createTransitionPublicApiGate,
    getTransitionPublicApiGateEnabled,
};
