const LEGACY_DESTRUCTIVE_ROUTE_MESSAGE = "该历史批量操作已停用，请使用受保护的单项管理流程。"

const quarantineLegacyDestructiveRoute = (_req, res) => (
    res.status(410).json({ message: LEGACY_DESTRUCTIVE_ROUTE_MESSAGE })
)

module.exports = {
    LEGACY_DESTRUCTIVE_ROUTE_MESSAGE,
    quarantineLegacyDestructiveRoute,
}
