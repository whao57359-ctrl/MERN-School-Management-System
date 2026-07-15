const assert = require('assert');
const Module = require('module');
const ids = { teacher:'64a000000000000000000001', other:'64a000000000000000000002', school:'64a000000000000000000003', schedule:'64a000000000000000000004', student:'64a000000000000000000005', danceClass:'64a000000000000000000006' };
const state = { schedule:null, created:null, storedCount:0, upsertCount:0 };
const chain = (value) => ({ select: async()=>value, populate(){return this}, then(resolve,reject){return Promise.resolve(value).then(resolve,reject)} });
const fakeSchedule = { findOne: async()=>state.schedule, findById: async()=>state.schedule };
const fakeReport = {
 findOneAndUpdate:(filter,payload)=>{state.upsertCount+=1;if(!state.created)state.storedCount+=1;state.created={_id:'report',...state.created,...payload};return chain(state.created)},
 create:async(payload)=>{state.storedCount+=1;state.created={_id:'report',...payload};return state.created},
 findById:()=>chain(state.created)
};
const fakeTeacher = { findById:()=>chain({_id:ids.teacher,name:'Teacher',school:ids.school}) };
const fakeMongoose={Types:{ObjectId:{isValid:v=>/^[a-f\d]{24}$/i.test(String(v||''))}}};
const original=Module._load;
Module._load=function(req,parent,isMain){if(req.endsWith('/privateLessonReportSchema.js'))return fakeReport;if(req.endsWith('/privateLessonScheduleSchema.js'))return fakeSchedule;if(req.endsWith('/teacherSchema.js'))return fakeTeacher;if(req.endsWith('/privateLessonSchedule-controller.js'))return{updatePrivateLessonScheduleStatus:async()=>null};if(req==='mongoose')return fakeMongoose;return original.call(this,req,parent,isMain)};
const {createPrivateLessonReport}=require('../controllers/privateLessonReport-controller.js');Module._load=original;
const invoke=async(body)=>{const out={statusCode:200};const res={status(c){out.statusCode=c;return this},send(v){out.body=v;return this},json(v){out.body=v;return this}};await createPrivateLessonReport({body,user:{id:ids.teacher,role:'Teacher',school:ids.school}},res);return out};
(async()=>{
 state.schedule={_id:ids.schedule,teacher:ids.teacher,school:ids.school,student:ids.student,studentName:'Test Student',danceClass:ids.danceClass,className:'Test Class',teacherName:'Teacher',lessonDate:'2026-07-12',startTime:'10:00',endTime:'11:00'};
 let r=await invoke({scheduleId:ids.schedule,student:ids.other,studentName:'forged',school:ids.other,lessonDate:'2020-01-01',focusArea:'focus',lessonContent:{danceTypes:[' 恰恰 ','恰恰',''],actions:[{name:' 纽约步 ',danceType:' 恰恰 ',category:' 复杂花步 '},{name:'纽约步',danceType:'恰恰',category:'复杂花步'},{name:''}],trainingFocus:' 节奏和重心 ',fitnessItems:[' 核心保持 ','核心保持']},scores:{physical:120,flexibility:-5,coordination:'42.7',technique:'',performance:'bad'}});assert.equal(r.statusCode,201);assert.equal(state.created.student,ids.student);assert.equal(state.created.school,ids.school);assert.equal(state.created.lessonDate,'2026-07-12');
 assert.deepEqual(state.created.lessonContent.danceTypes,['恰恰']);assert.equal(state.created.lessonContent.actions.length,1);assert.equal(state.created.lessonContent.actions[0].name,'纽约步');assert.deepEqual(state.created.lessonContent.fitnessItems,['核心保持']);
 assert.deepEqual(state.created.scores,{physical:100,flexibility:0,coordination:43,technique:null,performance:null});assert.equal(state.storedCount,1);
 r=await invoke({scheduleId:ids.schedule,professionalObservation:'second save'});assert.equal(r.statusCode,201);assert.equal(state.storedCount,1);assert.equal(state.upsertCount,2);assert.equal(state.created.professionalObservation,'second save');
 state.created=null;state.schedule=null;r=await invoke({scheduleId:ids.schedule});assert.equal(r.statusCode,403);assert.equal(state.created,null);
 r=await invoke({scheduleId:'bad'});assert.equal(r.statusCode,400);
 console.log('PrivateLessonReport ownership checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
