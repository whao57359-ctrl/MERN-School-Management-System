const HEADER_TYPES = Object.freeze(["standard", "brand", "simple"]);

const finitePositive = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const resolveCapsuleSafeRight = (wxApi) => {
  if (!wxApi || typeof wxApi.getMenuButtonBoundingClientRect !== "function") return 0;
  try {
    const capsuleRect = wxApi.getMenuButtonBoundingClientRect() || {};
    const windowInfo = typeof wxApi.getWindowInfo === "function"
      ? wxApi.getWindowInfo()
      : (typeof wxApi.getSystemInfoSync === "function" ? wxApi.getSystemInfoSync() : {});
    const windowWidth = finitePositive(windowInfo?.windowWidth);
    const capsuleLeft = finitePositive(capsuleRect.left);
    if (!windowWidth || !capsuleLeft || capsuleLeft >= windowWidth) return 0;
    const safeAreaRight = finitePositive(windowInfo?.safeArea?.right);
    const safeRightInset = safeAreaRight && safeAreaRight <= windowWidth
      ? windowWidth - safeAreaRight
      : 0;
    return Math.max(0, Math.ceil(windowWidth - capsuleLeft - safeRightInset));
  } catch (error) {
    return 0;
  }
};

Component({
  options: {
    multipleSlots: true
  },

  properties: {
    type: { type: String, value: "standard" },
    title: { type: String, value: "" },
    subtitle: { type: String, value: "" },
    showBack: { type: Boolean, value: true },
    backLabel: { type: String, value: "返回" },
    leftActionLabel: { type: String, value: "" },
    rightActionLabel: { type: String, value: "" },
    safeTop: { type: Boolean, value: true },
    capsuleAware: { type: Boolean, value: true }
  },

  data: {
    resolvedType: "standard",
    canGoBack: true,
    accessibilityLabel: "页面标题",
    capsuleSafeRightPx: 0,
    centerReservePx: 0,
    headerGeometryStyle: ""
  },

  observers: {
    "type,title,showBack,backLabel": function resolveHeader(type, title, showBack) {
      const resolvedType = HEADER_TYPES.includes(type) ? type : "standard";
      this.setData({
        resolvedType,
        canGoBack: resolvedType === "standard" && Boolean(showBack),
        accessibilityLabel: title ? `页面标题：${title}` : "页面标题"
      }, () => this.scheduleHeaderMeasure());
    },
    "safeTop,capsuleAware,leftActionLabel,rightActionLabel": function resolveSafeArea() {
      this.updateCapsuleSafeRight();
    }
  },

  lifetimes: {
    attached() {
      this._windowResizeHandler = () => {
        this.updateCapsuleSafeRight();
        this.scheduleHeaderMeasure();
      };
      if (typeof wx !== "undefined" && typeof wx.onWindowResize === "function") {
        wx.onWindowResize(this._windowResizeHandler);
      }
      this.updateCapsuleSafeRight();
    },

    ready() {
      this._readyForHeaderMeasure = true;
      this.scheduleHeaderMeasure();
    },

    detached() {
      if (
        this._windowResizeHandler
        && typeof wx !== "undefined"
        && typeof wx.offWindowResize === "function"
      ) {
        wx.offWindowResize(this._windowResizeHandler);
      }
      this._windowResizeHandler = null;
      this._readyForHeaderMeasure = false;
    }
  },

  methods: {
    updateCapsuleSafeRight() {
      const capsuleSafeRightPx = this.data.safeTop && this.data.capsuleAware
        ? resolveCapsuleSafeRight(typeof wx === "undefined" ? null : wx)
        : 0;
      if (capsuleSafeRightPx !== this.data.capsuleSafeRightPx) {
        this.setData({ capsuleSafeRightPx }, () => {
          this.updateHeaderGeometryStyle();
          this.scheduleHeaderMeasure();
        });
        return;
      }
      this.updateHeaderGeometryStyle();
      this.scheduleHeaderMeasure();
    },
    updateHeaderGeometryStyle() {
      const geometry = [];
      if (this.data.capsuleSafeRightPx > 0) {
        geometry.push(`--capsule-safe-right: ${this.data.capsuleSafeRightPx}px;`);
      }
      if (this.data.centerReservePx > 0) {
        geometry.push(`--header-center-reserve: ${this.data.centerReservePx}px;`);
      }
      const headerGeometryStyle = geometry.join(" ");
      if (headerGeometryStyle !== this.data.headerGeometryStyle) {
        this.setData({ headerGeometryStyle });
      }
    },
    scheduleHeaderMeasure() {
      if (!this._readyForHeaderMeasure) return;
      const run = () => {
        if (!this._readyForHeaderMeasure) return;
        this.measureHeaderSides();
      };
      if (typeof wx !== "undefined" && typeof wx.nextTick === "function") {
        wx.nextTick(run);
        return;
      }
      run();
    },
    measureHeaderSides() {
      if (!this._readyForHeaderMeasure || typeof this.createSelectorQuery !== "function") return;
      const geometry = {};
      const query = this.createSelectorQuery();
      query.select(".orpheus-page-header__row").boundingClientRect((rect) => {
        geometry.row = rect;
      });
      query.select(".orpheus-page-header__side--left").boundingClientRect((rect) => {
        geometry.left = rect;
      });
      query.select(".orpheus-page-header__side--right").boundingClientRect((rect) => {
        geometry.right = rect;
      });
      query.exec(() => {
        if (!this._readyForHeaderMeasure) return;
        const rowLeft = finitePositive(geometry.row?.left);
        const rowRight = finitePositive(geometry.row?.right);
        if (!rowRight || rowRight <= rowLeft) return;
        const leftReserve = geometry.left
          ? Math.max(0, finitePositive(geometry.left.right) - rowLeft)
          : 0;
        const rightLeft = geometry.right ? Number(geometry.right.left) : rowRight;
        const rightReserve = Number.isFinite(rightLeft)
          ? Math.max(0, rowRight - rightLeft)
          : 0;
        const centerReservePx = Math.ceil(Math.max(leftReserve, rightReserve));
        if (centerReservePx === this.data.centerReservePx) return;
        this.setData({ centerReservePx }, () => this.updateHeaderGeometryStyle());
      });
    },
    handleBack() {
      this.triggerEvent("back");
    },
    handleLeftAction() {
      this.triggerEvent("leftaction");
    },
    handleRightAction() {
      this.triggerEvent("rightaction");
    }
  }
});

module.exports = {
  HEADER_TYPES,
  resolveCapsuleSafeRight
};
