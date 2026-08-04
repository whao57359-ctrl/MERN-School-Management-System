const assert = require("assert");
const fs = require("fs");
const path = require("path");

const frontendRoot = path.resolve(__dirname, "..");
const packageJson = JSON.parse(fs.readFileSync(path.join(frontendRoot, "package.json"), "utf8"));
const appSource = fs.readFileSync(path.join(frontendRoot, "src", "App.js"), "utf8");
const authConfigSource = fs.readFileSync(
    path.join(frontendRoot, "src", "config", "publicAuthEntry.js"),
    "utf8",
);

const collectBuildFiles = (directory) => fs.readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
        const entryPath = path.join(directory, entry.name);
        assert(!entry.isSymbolicLink(), `production build must not contain symlinks: ${entryPath}`);
        if (entry.isDirectory()) return collectBuildFiles(entryPath);
        assert(entry.isFile(), `production build must contain regular files only: ${entryPath}`);
        return [entryPath];
    });

const productionBuild = packageJson.scripts["build:prod"] || "";
assert(productionBuild.includes("GENERATE_SOURCEMAP=false"));
assert(productionBuild.includes("REACT_APP_BASE_URL=/api"));
assert(productionBuild.includes("REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=true"));
assert(productionBuild.includes("REACT_APP_PRODUCTION_ADMIN_ONLY=true"));
assert(productionBuild.includes("BUILD_PATH=build-prod"));

assert(authConfigSource.includes("isProductionAdminOnly"));
assert(authConfigSource.includes("REACT_APP_PRODUCTION_ADMIN_ONLY === 'true'"));
assert(appSource.includes('isProductionAdminOnly ? <Navigate to="/Adminlogin" replace /> : <Homepage />'));
assert(appSource.includes('!isProductionAdminOnly &&'));
assert(appSource.includes('currentRole === "Teacher" && !isProductionAdminOnly'));
assert(appSource.includes('currentRole === "Student" && !isProductionAdminOnly'));
assert(appSource.includes('currentRole === "Parent" && !isProductionAdminOnly'));
assert(appSource.includes('currentRole !== null && currentRole !== "Admin"'));

const buildDirFlagIndex = process.argv.indexOf("--build-dir");
if (buildDirFlagIndex >= 0) {
    const buildDirArgument = process.argv[buildDirFlagIndex + 1];
    assert(buildDirArgument, "--build-dir requires the production build directory");
    const buildRoot = path.resolve(buildDirArgument);
    const indexPath = path.join(buildRoot, "index.html");
    const assetManifestPath = path.join(buildRoot, "asset-manifest.json");
    assert(fs.statSync(indexPath).isFile(), "production build index.html is missing");
    assert(fs.statSync(assetManifestPath).isFile(), "production build asset manifest is missing");
    const buildFiles = collectBuildFiles(buildRoot);
    assert(!buildFiles.some((file) => file.endsWith(".map")), "production build must not contain source maps");
    const javascriptFiles = buildFiles.filter((file) => file.endsWith(".js"));
    assert(javascriptFiles.length > 0, "production build JavaScript bundle is missing");
    const javascriptBundle = javascriptFiles.map((file) => fs.readFileSync(file, "utf8")).join("\n");
    assert(javascriptBundle.includes("/Adminlogin"), "production build is missing the Admin login route");
    ["/Teacherlogin", "/Studentlogin", "/Parentlogin"].forEach((route) => {
        assert(!javascriptBundle.includes(route), `production build still contains disabled public route: ${route}`);
    });
    const assetManifest = JSON.parse(fs.readFileSync(assetManifestPath, "utf8"));
    assert(Array.isArray(assetManifest.entrypoints) && assetManifest.entrypoints.length > 0);
    assert(!assetManifest.entrypoints.some((entry) => entry.endsWith(".map")));
}

console.log("Production Admin H5 surface checks passed.");
