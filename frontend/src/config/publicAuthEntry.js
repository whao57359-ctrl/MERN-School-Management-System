export const isPublicAuthEntryDisabled = (
    process.env.REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY === 'true'
);

export const isProductionAdminOnly = (
    process.env.REACT_APP_PRODUCTION_ADMIN_ONLY === 'true'
);
