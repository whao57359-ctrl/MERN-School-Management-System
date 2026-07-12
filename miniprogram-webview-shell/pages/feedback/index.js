Page({
  data:{text:"",notice:""},
  onLoad(){wx.setNavigationBarTitle({title:"问题反馈"})},
  updateText(e){this.setData({text:String(e.detail.value||""),notice:""})},
  copyFeedback(){const text=this.data.text.trim();if(!text)return this.setData({notice:"请先填写问题或建议。"});wx.setClipboardData({data:text,success:()=>this.setData({notice:"反馈内容已复制，请发送给管理员。"}),fail:()=>this.setData({notice:"复制失败，请长按文本手动复制。"})})},
  clearText(){this.setData({text:"",notice:""})},
  goBack(){wx.navigateBack({delta:1})}
});
