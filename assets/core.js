/* 计算内核 + 本地存储 + 通用 UI 片段。
   所有公式均为确定性的：同样的输入永远得到同样的输出，方便自检和答辩。 */

(function () {
  'use strict';

  const KEY = 'fitness.profile.v2';

  /* 活动系数：对应 Harris-Benedict 修订后的常用分级 */
  const ACT = {
    sedentary: { v: 1.2,   label: '久坐',   hint: '几乎不运动，日均步数 < 5000' },
    light:     { v: 1.375, label: '轻度活动', hint: '每周 1–2 次运动，或经常走路' },
    moderate:  { v: 1.55,  label: '中度活动', hint: '每周 3–4 次训练' },
    active:    { v: 1.725, label: '高强度',  hint: '每周 5–6 次训练' },
    athlete:   { v: 1.9,   label: '极高强度', hint: '每天训练或体力工作' },
  };

  const BMI_SEG = [
    { to: 18.5, name: '偏瘦', cls: 'low' },
    { to: 24,   name: '正常', cls: 'ok' },
    { to: 28,   name: '超重', cls: 'warn' },
    { to: 99,   name: '肥胖', cls: 'high' },
  ];

  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const r1 = (v) => Math.round(v * 10) / 10;
  const r0 = (v) => Math.round(v);

  function bmiCat(bmi) {
    const s = BMI_SEG.find((x) => bmi < x.to) || BMI_SEG[BMI_SEG.length - 1];
    return s;
  }

  function bfCat(bf, male) {
    if (male) {
      if (bf < 10) return { name: '偏低', cls: 'low' };
      if (bf < 18) return { name: '健康', cls: 'ok' };
      if (bf < 25) return { name: '偏高', cls: 'warn' };
      return { name: '肥胖', cls: 'high' };
    }
    if (bf < 18) return { name: '偏低', cls: 'low' };
    if (bf < 25) return { name: '健康', cls: 'ok' };
    if (bf < 32) return { name: '偏高', cls: 'warn' };
    return { name: '肥胖', cls: 'high' };
  }

  /* 主计算：一次算出全部指标，页面只负责展示 */
  function calc(p) {
    const male = p.sex === 'male';
    const h = p.height / 100;
    const w = p.weight;
    const a = p.age;

    const bmi = w / (h * h);
    const bmr = 10 * w + 6.25 * p.height - 5 * a + (male ? 5 : -161);
    const act = ACT[p.activity] || ACT.light;
    const tdee = bmr * act.v;
    const bf = clamp(1.2 * bmi + 0.23 * a - 10.8 * (male ? 1 : 0) - 5.4, 3, 60);

    const lo = 18.5 * h * h;
    const hi = 23.9 * h * h;
    const ideal = 22 * h * h;

    const notes = [];
    let goal = p.goal || 'lose';

    if (goal === 'lose' && bmi < 18.5) {
      goal = 'keep';
      notes.push('你的 BMI 低于健康下限，不建议减脂。已按「维持体重」为你计算热量。');
    }
    if (goal === 'lose' && bmi >= 18.5 && bmi < 24) {
      notes.push('你已在健康体重范围内，掉秤空间有限。更建议把目标换成「改善体成分」：体重几乎不变，但体脂下降、力量上升。');
    }
    if (goal === 'gain' && bmi >= 24) {
      notes.push('当前 BMI 已偏高，增重前先做 8–12 周减脂或体成分重塑会更划算。');
    }

    let targetW = w;
    if (goal === 'lose') targetW = Math.min(w, Math.max(ideal, lo + 0.5));
    if (goal === 'gain') targetW = Math.min(hi, Math.max(w, ideal));
    targetW = r1(targetW);

    const floorKcal = male ? 1500 : 1200;
    const hardFloor = Math.max(floorKcal, bmr * 1.05);
    let kcal;
    if (goal === 'lose') {
      kcal = clamp(tdee - 450, Math.min(hardFloor, tdee - 150), tdee - 150);
    } else if (goal === 'gain') {
      kcal = tdee + 300;
    } else {
      kcal = tdee;
    }
    kcal = r0(kcal);

    const deficit = tdee - kcal;
    const weeklyKg = (deficit * 7) / 7700;
    const weeks = weeklyKg > 0.02 ? Math.max(0, (w - targetW) / weeklyKg) : 0;

    /* 蛋白质：体脂偏高时按理想体重算，避免"按体重乘系数"把蛋白推到不合理的高位 */
    const proteinBase = bmi >= 28 ? ideal : w;
    const pg = r0(proteinBase * (goal === 'lose' ? 1.8 : 1.6));
    const fg = r0((kcal * 0.25) / 9);
    let cg = r0((kcal - pg * 4 - fg * 9) / 4);
    if (cg < 0) cg = 0;

    const water = r0((w * 35) / 50) * 50;

    if (goal === 'lose' && deficit < 250) {
      notes.push('你的基础代谢不高，可用的热量缺口很小。这种情况靠"少吃"效果有限，优先增加日常活动量（走路、爬楼）。');
    }
    if (weeklyKg > 1.0) {
      notes.push('当前速度超过每周 1kg，掉的多半是水分和肌肉。建议把缺口收小到 300–400 kcal。');
    }
    if (bmi >= 28) {
      notes.push('BMI 达到肥胖区间，建议先做一次体检（血压、血脂、血糖、尿酸），再开始高强度训练。');
    }
    if (a < 18) {
      notes.push('未满 18 岁仍在生长发育期，任何限制性饮食都建议先咨询医生或营养师。');
    }
    if (bmi < 18.5) {
      notes.push('体重偏低时，力量训练 + 足量蛋白比有氧更重要，目标是增肌而不是继续消耗。');
    }

    return {
      male, bmi: r1(bmi), bmiCat: bmiCat(bmi), bf: r1(bf), bfCat: bfCat(bf, male),
      bmr: r0(bmr), tdee: r0(tdee), act, kcal, deficit: r0(deficit),
      weeklyKg: Math.round(weeklyKg * 100) / 100, weeks: Math.round(weeks),
      lo: r1(lo), hi: r1(hi), ideal: r1(ideal), targetW,
      macros: { p: pg, c: cg, f: fg },
      macroKcal: pg * 4 + cg * 4 + fg * 9,
      water, goal, notes,
      grain: goal === 'lose' ? [r0(Math.max(tdee - 600, hardFloor)), r0(tdee - 300)] : null,
    };
  }

  const store = {
    get() {
      try {
        const raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    set(p) {
      try {
        localStorage.setItem(KEY, JSON.stringify(p));
      } catch (e) { /* 隐私模式下忽略 */ }
    },
    clear() {
      try { localStorage.removeItem(KEY); } catch (e) {}
    },
  };

  const NAV = [
    ['index.html', '评估'],
    ['diet.html', '饮食计划'],
    ['foods.html', '食物库'],
    ['exercises.html', '动作库'],
    ['plan.html', '周计划'],
  ];

  function mountNav(active) {
    const host = document.querySelector('[data-nav]');
    if (!host) return;
    const links = NAV.map(
      ([href, label]) =>
        `<a href="${href}" class="${href === active ? 'on' : ''}">${label}</a>`
    ).join('');
    host.innerHTML = `
      <div class="nav-inner">
        <a class="brand" href="index.html">
          <span class="mark"><i></i></span>
          <span class="brand-txt">体感<em>Fit</em></span>
        </a>
        <nav class="nav-links">${links}</nav>
        <a class="nav-cta" href="index.html#form">重新评估</a>
      </div>`;
  }

  /* 没有档案时（例如 file:// 下 localStorage 被禁用）退回示例数据，
     保证任何打开方式都能看到完整页面，而不是被弹回首页。 */
  const DEFAULT_PROFILE = { sex: 'male', age: 20, height: 170, weight: 68, activity: 'light', goal: 'lose' };
  let demoMode = false;

  function requireProfile() {
    const p = store.get();
    if (p) return p;
    demoMode = true;
    return Object.assign({}, DEFAULT_PROFILE);
  }

  function demoNote() {
    return demoMode
      ? `<div class="note" style="margin-bottom:18px">当前用的是示例数据（男 · 170cm · 68kg · 20 岁）。
           <a href="index.html#form" style="color:var(--brand);font-weight:600">填你自己的数据 →</a></div>`
      : '';
  }

  function emptyState(host, title, text) {
    host.innerHTML = `<div class="empty">
      <div class="empty-ico">◎</div>
      <h3>${title}</h3>
      <p>${text}</p>
      <a class="btn btn-primary" href="index.html#form">去填写身体数据</a>
    </div>`;
  }

  window.Fit = { ACT, store, calc, mountNav, requireProfile, demoNote, emptyState, bmiCat, clamp, r1 };
})();
