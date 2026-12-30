/*! Phaser Core.TimeStep (Phaser Studio)
The MIT License (MIT)

Copyright (c) 2026 Richard Davey, Phaser Studio Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
const Phaser=(()=>{const w={65898(o,p,h){/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */var u=h(83419),a=h(35154),f=h(29747),r=h(43092),s=new u({initialize:function(i,e){this.game=i,this.raf=new r,this.started=!1,this.running=!1,this.minFps=a(e,"min",5),this.targetFps=a(e,"target",60),this.fpsLimit=a(e,"limit",0),this.hasFpsLimit=this.fpsLimit>0,this._limitRate=this.hasFpsLimit?1e3/this.fpsLimit:0,this._limitDelta=0,this._stepDelta=0,this._min=1e3/this.minFps,this._target=1e3/this.targetFps,this.actualFps=this.targetFps,this.nextFpsUpdate=0,this.framesThisSecond=0,this.callback=f,this.forceSetTimeOut=a(e,"forceSetTimeOut",!1),this.time=0,this.startTime=0,this.lastTime=0,this.frame=0,this.inFocus=!0,this.pauseDuration=0,this._pauseTime=0,this._coolDown=0,this.delta=0,this.deltaIndex=0,this.deltaHistory=[],this.deltaSmoothingMax=a(e,"deltaHistory",10),this.panicMax=a(e,"panicMax",120),this.rawDelta=0,this.now=0,this.smoothStep=a(e,"smoothStep",!0)},blur:function(){this.inFocus=!1},focus:function(){this.inFocus=!0,this.resetDelta()},pause:function(){this._pauseTime=window.performance.now()},resume:function(){this.resetDelta(),this.pauseDuration=this.time-this._pauseTime,this.startTime+=this.pauseDuration},resetDelta:function(){var t=window.performance.now();this.time=t,this.lastTime=t,this.nextFpsUpdate=t+1e3,this.framesThisSecond=0;for(var i=0;i<this.deltaSmoothingMax;i++)this.deltaHistory[i]=Math.min(this._target,this.deltaHistory[i]);this.delta=0,this._limitDelta=0,this._stepDelta=0,this.deltaIndex=0,this._coolDown=this.panicMax},start:function(t){if(this.started)return this;this.started=!0,this.running=!0;for(var i=0;i<this.deltaSmoothingMax;i++)this.deltaHistory[i]=this._target;this.resetDelta(),this.startTime=window.performance.now(),this.callback=t;var e=this.hasFpsLimit?this.stepLimitFPS.bind(this):this.step.bind(this);this.raf.start(e,this.forceSetTimeOut,this._target)},smoothDelta:function(t){var i=this.deltaIndex,e=this.deltaHistory,n=this.deltaSmoothingMax;(this._coolDown>0||!this.inFocus)&&(this._coolDown--,t=Math.min(t,this._target)),t>this._min&&(t=e[i],t=Math.min(t,this._min)),e[i]=t,this.deltaIndex++,this.deltaIndex>=n&&(this.deltaIndex=0);for(var m=0,l=0;l<n;l++)m+=e[l];return m/=n,m},updateFPS:function(t){this.actualFps=.25*this.framesThisSecond+.75*this.actualFps,this.nextFpsUpdate=t+1e3,this.framesThisSecond=0},stepLimitFPS:function(t){this.now=t;var i=Math.max(0,t-this.lastTime);this.rawDelta=i,this.time+=this.rawDelta,this.smoothStep&&(i=this.smoothDelta(i)),this._stepDelta+=i,this._limitDelta+=i,this.delta=this._stepDelta,t>=this.nextFpsUpdate&&this.updateFPS(t),this.framesThisSecond++,this._limitDelta>=this._limitRate&&(this._limitDelta%=this._limitRate,this._stepDelta=0,this.callback(t,this.delta)),this.lastTime=t,this.frame++},step:function(t){this.now=t;var i=Math.max(0,t-this.lastTime);this.rawDelta=i,this.time+=this.rawDelta,this.smoothStep&&(i=this.smoothDelta(i)),this.delta=i,t>=this.nextFpsUpdate&&this.updateFPS(t),this.framesThisSecond++,this.callback(t,i),this.lastTime=t,this.frame++},tick:function(){var t=window.performance.now();this.hasFpsLimit?this.stepLimitFPS(t):this.step(t)},sleep:function(){this.running&&(this.raf.stop(),this.running=!1)},wake:function(t){t===void 0&&(t=!1);var i=window.performance.now();if(!this.running){t&&(this.startTime+=-this.lastTime+(this.lastTime+i));var e=this.hasFpsLimit?this.stepLimitFPS.bind(this):this.step.bind(this);this.raf.start(e,this.forceSetTimeOut,this._target),this.running=!0,this.nextFpsUpdate=i+1e3,this.framesThisSecond=0,this.fpsLimitTriggered=!1,this.tick()}},getDuration:function(){return Math.round(this.lastTime-this.startTime)/1e3},getDurationMS:function(){return Math.round(this.lastTime-this.startTime)},setFPSLimit:function(t){if(this.hasFpsLimit!==t>0&&(this._limitDelta=0,this._stepDelta=0),this.fpsLimit=t,this.hasFpsLimit=this.fpsLimit>0,this._limitRate=this.hasFpsLimit?1e3/this.fpsLimit:0,this.running){var i=this.hasFpsLimit?this.stepLimitFPS.bind(this):this.step.bind(this);this.raf.stop(),this.raf.start(i,this.forceSetTimeOut,this._limitRate)}return this},stop:function(){return this.running=!1,this.started=!1,this.raf.stop(),this},destroy:function(){this.stop(),this.raf.destroy(),this.raf=null,this.game=null,this.callback=null}});o.exports=s},83419(o){/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */function p(s){return!!s.get&&typeof s.get=="function"||!!s.set&&typeof s.set=="function"}function h(s,t,i){var e=i?s[t]:Object.getOwnPropertyDescriptor(s,t);return!i&&e.value&&typeof e.value=="object"&&(e=e.value),e&&p(e)?(typeof e.enumerable>"u"&&(e.enumerable=!0),typeof e.configurable>"u"&&(e.configurable=!0),e):!1}function u(s,t){var i=Object.getOwnPropertyDescriptor(s,t);return i?(i.value&&typeof i.value=="object"&&(i=i.value),i.configurable===!1):!1}function a(s,t,i,e){for(var n in t)if(t.hasOwnProperty(n)){var m=h(t,n,i);if(m!==!1){var l=e||s;if(u(l.prototype,n)){if(r.ignoreFinals)continue;throw new Error("cannot override final property '"+n+"', set Class.ignoreFinals = true to skip")}Object.defineProperty(s.prototype,n,m)}else s.prototype[n]=t[n]}}function f(s,t){if(t){Array.isArray(t)||(t=[t]);for(var i=0;i<t.length;i++)a(s,t[i].prototype||t[i])}}function r(s){s||(s={});var t,i;if(s.initialize){if(typeof s.initialize!="function")throw new Error("initialize must be a function");t=s.initialize,delete s.initialize}else if(s.Extends){var e=s.Extends;t=function(){e.apply(this,arguments)}}else t=function(){};s.Extends?(t.prototype=Object.create(s.Extends.prototype),t.prototype.constructor=t,i=s.Extends,delete s.Extends):t.prototype.constructor=t;var n=null;return s.Mixins&&(n=s.Mixins,delete s.Mixins),f(t,n),a(t,s,!0,i),t}r.extend=a,r.mixin=f,r.ignoreFinals=!1,o.exports=r},35154(o){/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */var p=function(h,u,a,f){if(!h&&!f||typeof h=="number")return a;if(h&&h.hasOwnProperty(u))return h[u];if(f&&f.hasOwnProperty(u))return f[u];if(u.indexOf(".")!==-1){for(var r=u.split("."),s=h,t=f,i=a,e=a,n=!0,m=!0,l=0;l<r.length;l++)s&&s.hasOwnProperty(r[l])?(i=s[r[l]],s=s[r[l]]):n=!1,t&&t.hasOwnProperty(r[l])?(e=t[r[l]],t=t[r[l]]):m=!1;return n?i:m?e:a}else return a};o.exports=p},29747(o){/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */var p=function(){};o.exports=p},43092(o,p,h){/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */var u=h(83419),a=h(29747),f=new u({initialize:function(){this.isRunning=!1,this.callback=a,this.isSetTimeOut=!1,this.timeOutID=null,this.delay=0;var s=this;this.step=function t(i){s.callback(i),s.isRunning&&(s.timeOutID=window.requestAnimationFrame(t))},this.stepTimeout=function t(){s.isRunning&&(s.timeOutID=window.setTimeout(t,s.delay)),s.callback(window.performance.now())}},start:function(r,s,t){this.isRunning||(this.callback=r,this.isSetTimeOut=s,this.delay=t,this.isRunning=!0,this.timeOutID=s?window.setTimeout(this.stepTimeout,0):window.requestAnimationFrame(this.step))},stop:function(){this.isRunning=!1,this.isSetTimeOut?clearTimeout(this.timeOutID):window.cancelAnimationFrame(this.timeOutID)},destroy:function(){this.stop(),this.callback=a}});o.exports=f}},c={};function d(o){if(!c[o]){const p=c[o]={exports:{}};w[o](p,p.exports,d)}return c[o].exports}return{Core:{TimeStep:d(65898)}}})();
