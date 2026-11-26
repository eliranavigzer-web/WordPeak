import{t as e}from"./createLucideIcon-CDeEmluQ.js";var t=e(`message-circle`,[[`path`,{d:`M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719`,key:`1sd12s`}]]),n={he:{claimReward:`היי! 🎉
אני {{name}} ואני לומד/ת אנגלית ב-EnglishApp!
צברתי {{xp}} נקודות ניסיון ורצף של {{streak}} ימים! 🔥
מגיע לי פרס? 🎁`,achievementShare:`היי! 🏆
אני {{name}} והשגתי הישג חדש ב-EnglishApp!
{{achievement}}
כבר יש לי {{xp}} נקודות ו-{{streak}} ימים ברצף!`},en:{claimReward:`Hey! 🎉
I'm {{name}} and I'm learning English on EnglishApp!
I've earned {{xp}} XP and a {{streak}}-day streak! 🔥
Can I get a reward? 🎁`,achievementShare:`Hey! 🏆
I'm {{name}} and I just unlocked a new achievement on EnglishApp!
{{achievement}}
I now have {{xp}} XP and a {{streak}}-day streak!`}},r={he:`היי {{rivalName}}! 🏃‍♀️💨
עברתי אותך ב-EnglishApp!
אני עכשיו במקום {{rank}}! בוא תנסה לתפוס אותי 😎`,en:`Hey {{rivalName}}! 🏃‍♀️💨
I just overtook you on EnglishApp!
I'm now in position #{{rank}}! Try to catch me 😎`};function i(e,t){let n=e;for(let[e,r]of Object.entries(t))n=n.replaceAll(`{{${e}}}`,String(r));return n}function a(e){let t=n[e.lang].claimReward,r=i(t,{name:e.name,xp:e.xp,streak:e.streak});return`https://wa.me/?text=${encodeURIComponent(r)}`}function o(e){let t=n[e.lang].achievementShare,r=i(t,{name:e.name,xp:e.xp,streak:e.streak,achievement:e.achievementTitle});return`https://wa.me/?text=${encodeURIComponent(r)}`}function s(e){let t=r[e.lang],n=i(t,{rivalName:e.rivalName,rank:e.rank});return`https://wa.me/?text=${encodeURIComponent(n)}`}export{t as i,a as n,s as r,o as t};
//# sourceMappingURL=whatsapp-CoOwA_1R.js.map