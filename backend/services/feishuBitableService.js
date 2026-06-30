const https = require("https");

const FEISHU_API_HOST = "open.feishu.cn";
const TENANT_ACCESS_TOKEN_PATH = "/open-apis/auth/v3/tenant_access_token/internal";
const DEFAULT_PAGE_SIZE = 500;

class FeishuApiError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "FeishuApiError";
    this.code = details.code || "feishu_api_error";
    this.statusCode = details.statusCode;
    this.feishuCode = details.feishuCode;
    this.requestId = details.requestId;
  }
}

const createSafeFeishuError = (message, response = {}, statusCode) => (
  new FeishuApiError(message, {
    statusCode,
    feishuCode: response.code,
    requestId: response.request_id || response.requestId,
  })
);

const parseJsonResponse = (text) => {
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new FeishuApiError("Feishu API returned invalid JSON", {
      code: "invalid_feishu_json",
    });
  }
};

const requestJson = ({ method = "GET", path, headers = {}, body }) => (
  new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : "";
    const request = https.request(
      {
        hostname: FEISHU_API_HOST,
        method,
        path,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (response) => {
        let responseText = "";

        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          responseText += chunk;
        });
        response.on("end", () => {
          try {
            const parsed = parseJsonResponse(responseText);

            if (response.statusCode < 200 || response.statusCode >= 300) {
              reject(createSafeFeishuError("Feishu API request failed", parsed, response.statusCode));
              return;
            }

            resolve(parsed);
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    request.on("error", (error) => {
      reject(new FeishuApiError("Feishu API network request failed", {
        code: "feishu_network_error",
      }));
    });

    if (payload) {
      request.write(payload);
    }
    request.end();
  })
);

const getTenantAccessToken = async ({ appId, appSecret }) => {
  const response = await requestJson({
    method: "POST",
    path: TENANT_ACCESS_TOKEN_PATH,
    body: {
      app_id: appId,
      app_secret: appSecret,
    },
  });

  if (response.code !== 0 || !response.tenant_access_token) {
    throw createSafeFeishuError("Feishu tenant access token request failed", response);
  }

  return response.tenant_access_token;
};

const createRecordsPath = ({ appToken, tableId, pageToken, pageSize }) => {
  const params = new URLSearchParams({
    page_size: String(pageSize || DEFAULT_PAGE_SIZE),
  });

  if (pageToken) {
    params.set("page_token", pageToken);
  }

  return `/open-apis/bitable/v1/apps/${encodeURIComponent(appToken)}/tables/${encodeURIComponent(tableId)}/records?${params.toString()}`;
};

const readBitableRecords = async ({ appToken, tableId, tenantAccessToken, pageSize = DEFAULT_PAGE_SIZE }) => {
  const records = [];
  let pageToken = "";

  do {
    const response = await requestJson({
      path: createRecordsPath({ appToken, tableId, pageToken, pageSize }),
      headers: {
        Authorization: `Bearer ${tenantAccessToken}`,
      },
    });

    if (response.code !== 0) {
      throw createSafeFeishuError("Feishu Bitable records request failed", response);
    }

    const data = response.data || {};
    records.push(...(Array.isArray(data.items) ? data.items : []));
    pageToken = data.has_more ? data.page_token || "" : "";
  } while (pageToken);

  return records;
};

const readFeishuFactSourceRecords = async (config) => {
  const tenantAccessToken = await getTenantAccessToken({
    appId: config.appId,
    appSecret: config.appSecret,
  });

  const commonOptions = {
    appToken: config.appToken,
    tenantAccessToken,
  };

  const [students, classes, enrollments, classSchedule] = await Promise.all([
    readBitableRecords({ ...commonOptions, tableId: config.tableIds.students }),
    readBitableRecords({ ...commonOptions, tableId: config.tableIds.classes }),
    readBitableRecords({ ...commonOptions, tableId: config.tableIds.enrollments }),
    readBitableRecords({ ...commonOptions, tableId: config.tableIds.classSchedule }),
  ]);

  return {
    students,
    classes,
    enrollments,
    classSchedule,
  };
};

module.exports = {
  FeishuApiError,
  getTenantAccessToken,
  readBitableRecords,
  readFeishuFactSourceRecords,
};
