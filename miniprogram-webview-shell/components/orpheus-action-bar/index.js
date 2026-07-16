const safeHeight = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

Component({
  properties: {
    primaryLabel: { type: String, value: "保存" },
    secondaryLabel: { type: String, value: "" },
    primaryVariant: { type: String, value: "primary" },
    secondaryVariant: { type: String, value: "secondary" },
    primaryLoading: { type: Boolean, value: false },
    secondaryLoading: { type: Boolean, value: false },
    primaryDisabled: { type: Boolean, value: false },
    secondaryDisabled: { type: Boolean, value: false },
    reserveSpace: { type: Boolean, value: true },
    keyboardAware: { type: Boolean, value: true },
    keyboardHeight: { type: Number, value: 0 },
    tabBarOffset: { type: Number, value: 0 }
  },

  data: {
    autoKeyboardHeight: 0,
    bottomOffsetPx: 0,
    barHeightPx: 0,
    spacerStyle: "--action-bar-offset: 0px;"
  },

  observers: {
    "keyboardHeight,tabBarOffset,keyboardAware": function updateConfiguredOffset() {
      this.updateBottomOffset();
    },
    "primaryLabel,secondaryLabel,primaryLoading,secondaryLoading,primaryVariant,secondaryVariant": function updateBarGeometry() {
      this.scheduleMeasure();
    }
  },

  lifetimes: {
    attached() {
      this._keyboardHeightHandler = ({ height } = {}) => {
        const autoKeyboardHeight = this.data.keyboardAware ? safeHeight(height) : 0;
        this.setData({ autoKeyboardHeight }, () => this.updateBottomOffset());
      };
      if (typeof wx !== "undefined" && typeof wx.onKeyboardHeightChange === "function") {
        wx.onKeyboardHeightChange(this._keyboardHeightHandler);
      }
      this._windowResizeHandler = () => this.scheduleMeasure();
      if (typeof wx !== "undefined" && typeof wx.onWindowResize === "function") {
        wx.onWindowResize(this._windowResizeHandler);
      }
      this.updateBottomOffset();
    },

    ready() {
      this._readyForMeasure = true;
      this.scheduleMeasure();
    },

    detached() {
      if (
        this._keyboardHeightHandler
        && typeof wx !== "undefined"
        && typeof wx.offKeyboardHeightChange === "function"
      ) {
        wx.offKeyboardHeightChange(this._keyboardHeightHandler);
      }
      this._keyboardHeightHandler = null;
      if (
        this._windowResizeHandler
        && typeof wx !== "undefined"
        && typeof wx.offWindowResize === "function"
      ) {
        wx.offWindowResize(this._windowResizeHandler);
      }
      this._windowResizeHandler = null;
      this._readyForMeasure = false;
    }
  },

  methods: {
    updateBottomOffset() {
      const keyboardOffset = this.data.keyboardAware
        ? Math.max(safeHeight(this.data.keyboardHeight), safeHeight(this.data.autoKeyboardHeight))
        : 0;
      const bottomOffsetPx = Math.max(keyboardOffset, safeHeight(this.data.tabBarOffset));
      if (bottomOffsetPx !== this.data.bottomOffsetPx) {
        this.setData({ bottomOffsetPx }, () => this.updateSpacerStyle());
        return;
      }
      this.updateSpacerStyle();
    },

    updateSpacerStyle() {
      const bottomOffsetPx = safeHeight(this.data.bottomOffsetPx);
      const barHeightPx = safeHeight(this.data.barHeightPx);
      const spacerStyle = barHeightPx
        ? `height: calc(${barHeightPx}px + ${bottomOffsetPx}px);`
        : `--action-bar-offset: ${bottomOffsetPx}px;`;
      if (spacerStyle !== this.data.spacerStyle) this.setData({ spacerStyle });
    },

    scheduleMeasure() {
      if (!this._readyForMeasure) return;
      const run = () => {
        if (!this._readyForMeasure) return;
        this.measureActionBar();
      };
      if (typeof wx !== "undefined" && typeof wx.nextTick === "function") {
        wx.nextTick(run);
        return;
      }
      run();
    },

    measureActionBar() {
      if (!this._readyForMeasure || typeof this.createSelectorQuery !== "function") return;
      this.createSelectorQuery()
        .select(".orpheus-action-bar")
        .boundingClientRect((rect) => {
          if (!this._readyForMeasure) return;
          const barHeightPx = Math.ceil(safeHeight(rect?.height));
          if (!barHeightPx || barHeightPx === this.data.barHeightPx) return;
          this.setData({ barHeightPx }, () => this.updateSpacerStyle());
        })
        .exec();
    },

    handlePrimary() {
      if (this.data.primaryDisabled || this.data.primaryLoading) return;
      this.triggerEvent("primary");
    },

    handleSecondary() {
      if (this.data.secondaryDisabled || this.data.secondaryLoading) return;
      this.triggerEvent("secondary");
    }
  }
});

module.exports = {
  safeHeight
};
