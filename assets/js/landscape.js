// Homepage landscape: the prototype's engine (DC 464–1090) with React swapped for a tiny SVG patcher.
(() => {
const SVGNS = 'http://www.w3.org/2000/svg';
const h = (tag, props, ...kids) => ({ tag, props: props || {}, kids: kids.flat().filter(k => k != null && k !== false) });
// React prop names → SVG attributes (strokeWidth → stroke-width); viewBox keeps its case
const attr = k => k === 'viewBox' ? k : k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const setProps = (el, props, old) => {
  for (const k in old) if (!(k in props) || props[k] == null) { if (k.startsWith('on')) el[k.toLowerCase()] = null; else if (k !== 'style') el.removeAttribute(attr(k)); }
  for (const k in props) {
    const v = props[k];
    if (v == null) continue;  // React omits null/undefined props
    if (k.startsWith('on')) el[k.toLowerCase()] = v;
    else if (k === 'style') Object.assign(el.style, v);
    else if (old[k] !== v) el.setAttribute(attr(k), v);
  }
};
// positional diff, like React without keys: same tag → update attributes, else replace
const patch = (parent, el, old, node) => {
  if (typeof node !== 'object') {
    if (el && el.nodeType === 3) { if (el.nodeValue !== String(node)) el.nodeValue = node; return el; }
    const t = document.createTextNode(node); el ? parent.replaceChild(t, el) : parent.appendChild(t); return t;
  }
  if (!el || !old || typeof old !== 'object' || old.tag !== node.tag) {
    const n = document.createElementNS(SVGNS, node.tag); setProps(n, node.props, {});
    node.kids.forEach(k => patch(n, null, null, k));
    el ? parent.replaceChild(n, el) : parent.appendChild(n); return n;
  }
  setProps(el, node.props, old.props);
  const kids = [...el.childNodes];
  node.kids.forEach((k, i) => patch(el, kids[i], old.kids[i], k));
  for (let i = kids.length - 1; i >= node.kids.length; i--) el.removeChild(kids[i]);
  return el;
};

let TOPICS;
const CANCEL = 'cancel';
const INK = '#2E2C28', PAPER = '#FCFCFF', RUST = '#C65A3A', SEPIA = '#8E7764';
const Z = 1.4;
const DEC0 = { pan: 0, ck1: 0, ck2: 0, ck3: 0, ck4: 0, wS: 0, wH: 0, wT: 0, tS: 0, tA: 0, tT: 0, hS: 0, hN: 0, hT: 0, gT: 0, xl: 0 };  // bench decision panel + gear set aside + crossed legs
const SC = {
  target: { img: 'target', crop: [168, 266, 104, 132], a: [353, 432], c: [226, 316] },
  bubble: { img: 'neuro', crop: [468, 138, 210, 125], a: [488, 406], c: [590, 195] },
  tree: { img: 'tree', crop: [930, 100, 190, 180], a: [1120, 300], c: [1020, 188] },  // change from prototype: tree 12 further back (was crop y 112, c y 200)
  bench: { img: 'bench', crop: [218, 486, 170, 108], a: [395, 588], c: [300, 540] }
};
const LAY = {
  h: { w: 1536, h: 752, y0: 78, hub: [740, 533], t: {
    target: { a: [355, 361.2], c: [520, 400], lab: [96, 172], card: [300, 227, 'l', 't'] },
    bubble: { a: [648, 388], c: [690, 380], lab: [604, 86], card: [860, 115.2, 'l', 't'] },
    tree: { a: [1405, 352.6], c: [900, 420], lab: [1190, 113.5], card: [1190, 184, 'r', 't'] },
    bench: { a: [857, 790], c: [800, 680], lab: [472, 736], card: [472, 728, 'l', 'b'], dec: [-357, -192, -209, -109] }  // decision panel: checklist corner, stage centre (from a)  // change: was bottom-left (a 330,739.6)
  } },
  // phones: the desktop scene folded into a portrait frame (figure in the middle, two scenes above, two below) so the
  // whole game fits one screen; 600 units wide renders the art at ~0.65 scale on a 390px phone
  v: { w: 600, h: 880, y0: 70, hub: [297.2, 533.9], t: {
    target: { a: [190, 300], lab: [20, 84] },  // trail ends under the target; a sits right of it so the target clears the left edge
    tree: { a: [552, 345], lab: [585, 84, 'r'] },
    bubble: { a: [40, 830], lab: [20, 878] },  // the cloud is wide: it fits only in the pocket left of the lower-left trail; the long label fits only in the bottom row, level with Decision making
    bench: { a: [565, 855], lab: [585, 878, 'r'], dec: [-95, -317, -52, -146] }  // panel in the pocket right of the trail: checklist stacked over the stage, stage clear of the standing figure's head
  } }
};
const VTUFTS = [['t6c', 40, 410, 0.8], ['t12c', 330, 395, 0.7], ['t8c', 395, 580, 0.75], ['t14c', 250, 905, 0.75], ['t5c', 140, 902, 0.6],
  // along the trails
  ['s5',118,303,0.81],['s4',91,403,0.92],['s5',189,446,1],['t4c',568,387,0.48],['s4',427,429,0.94],['t6c',164,771,0.51],['t6c',281,749,0.6],['s5',305,652,0.9],['s4',340,838,1],['t14c',376,707,0.49],['s3',345,612,0.91]];
const ARTP = window.LANDSCAPE_ART;
// centre lines of the drawn trails (TRAIL_EDGES), hub = the fork
const WALK = [
  'M740.0 533.0 L740.0 525.0 L740.8 517.0 L740.3 509.1 L738.7 501.2 L736.9 493.3 L735.0 485.5 L732.4 477.8 L728.7 470.7 L723.9 464.1 L718.3 458.2 L712.1 452.9 L705.4 448.1 L698.5 443.9 L691.3 440.0 L684.1 436.2 L677.0 432.2 L670.0 427.8 L663.6 422.8 L658.1 416.9 L654.0 409.9 L651.1 402.1 L649.4 394.3',
  'M740.0 533.0 L732.7 529.7 L724.9 527.6 L717.1 525.6 L709.4 523.3 L701.9 520.5 L694.7 517.1 L687.5 513.7 L680.2 510.5 L672.8 507.6 L665.2 505.1 L657.6 502.7 L649.9 500.6 L642.2 498.5 L634.4 496.5 L626.6 494.5 L618.9 492.4 L611.2 490.1 L603.5 487.5 L595.9 484.7 L588.3 481.5 L581.0 477.8 L574.4 473.0 L569.1 467.1 L565.0 460.1 L561.8 452.5 L558.7 444.9 L555.6 437.4 L552.2 430.1 L548.4 423.2 L543.9 416.6 L538.7 410.7 L533.2 405.1 L527.9 399.7 L523.0 394.3 L518.0 389.0 L512.8 384.1 L507.1 379.4 L500.9 375.2 L494.4 371.3 L487.5 367.8 L480.4 364.7 L472.9 362.2 L465.2 360.6 L457.3 359.6 L449.3 359.1 L441.3 358.7 L433.3 358.3 L425.3 358.1 L417.3 358.0 L409.3 358.2 L401.3 358.6 L393.4 359.1 L385.4 359.6 L377.4 360.0 L369.4 360.4 L361.4 360.7',
  'M740.0 533.0 L737.8 540.7 L737.1 548.3 L737.2 555.6 L738.6 562.5 L741.6 568.5 L746.0 573.5 L751.5 577.6 L757.8 581.0 L764.6 584.0 L771.8 586.7 L779.2 589.2 L786.7 591.6 L794.3 594.0 L801.9 596.4 L809.4 599.1 L816.8 601.9 L824.4 604.6 L831.9 607.2 L839.5 609.8 L847.1 612.7 L854.6 616.1 L861.8 619.9 L868.8 624.2 L875.5 628.8 L881.9 633.8 L887.9 639.1 L893.4 644.7 L898.3 650.6 L902.7 657.0 L906.3 663.7 L909.3 670.9 L911.5 678.3 L912.9 686.0 L913.4 693.7 L912.8 701.4 L911.4 708.9 L909.1 716.0 L906.1 722.8 L902.5 729.3 L898.2 735.6 L893.6 741.8 L889.0 748.2 L884.9 754.9 L881.1 761.8 L877.0 768.5 L872.1 774.7 L866.7 780.5 L861.0 786.1',
  'M740.0 533.0 L746.9 528.9 L754.4 526.0 L761.9 523.1 L769.3 519.8 L776.4 516.3 L783.4 512.5 L790.4 508.9 L797.3 505.4 L804.4 502.1 L811.5 498.9 L818.8 495.8 L826.2 492.8 L833.7 489.9 L841.2 487.2 L848.8 484.6 L856.4 482.1 L864.0 479.7 L871.6 477.4 L879.3 475.2 L887.0 472.9 L894.7 470.7 L902.3 468.4 L909.9 465.9 L917.4 463.2 L924.9 460.3 L932.2 457.1 L939.3 453.5 L946.1 449.5 L952.5 445.0 L958.4 439.9 L963.8 434.2 L968.2 427.9 L971.7 420.9 L974.4 413.5 L976.5 405.8 L978.2 397.9 L979.9 389.9 L981.7 381.9 L984.2 374.2 L987.3 366.7 L991.3 359.7 L996.0 353.1 L1001.5 347.1 L1007.4 341.5 L1013.6 336.3 L1020.0 331.5 L1026.6 327.0 L1033.5 323.1 L1040.6 319.5 L1047.9 316.4 L1055.3 313.4 L1062.9 310.6 L1070.6 308.2 L1078.4 306.5 L1086.5 305.5 L1094.5 304.6 L1102.6 303.4 L1110.6 301.9 L1118.7 301.2 L1126.7 301.7 L1134.7 303.2 L1142.7 304.8 L1150.6 306.3 L1158.4 307.7 L1166.2 309.3 L1173.9 311.3 L1181.3 314.1 L1187.8 318.0 L1193.5 323.2 L1198.4 329.2 L1203.1 335.6 L1207.6 341.9 L1212.6 347.7 L1218.5 352.5 L1225.3 356.2 L1232.6 358.9 L1240.3 360.8 L1248.0 362.3 L1255.8 363.3 L1263.7 364.0 L1271.7 364.5 L1279.7 364.9 L1287.6 365.1 L1295.6 365.1 L1303.5 364.7 L1311.5 363.9 L1319.4 362.8 L1327.3 361.5 L1335.2 360.1 L1343.0 358.6 L1350.9 357.2 L1358.8 356.1 L1366.7 355.3 L1374.7 354.8 L1382.7 354.4 L1390.7 354.0 L1398.7 353.4',
];
// trails from pathways.svg (drawn in a 1600x960 frame over the mockup); TRAIL_FIT maps that frame onto the drawing units
const TRAIL_FIT = 'matrix(1.0264 0 0 1.0264 -46.98 -56.33)';
const TRAIL_EDGES = [
  'M306 399 C340 419 385 398 428 396 C484 389 532 403 557 430 C573 447 580 467 584 480 M587 487 C598 514 630 525 675 536 C715 546 740 557 752 572',
  'M307 404 C328 413 349 414 371 411 M387 410 C435 403 478 399 513 416 C543 429 557 448 564 471 M568 479 C574 507 593 522 627 534 C669 548 710 551 732 573',
  'M685 442 C688 459 707 469 730 480 C758 495 775 518 769 541 C766 553 759 565 752 572 M667 443 C667 464 687 477 711 489 M718 492 C739 502 754 515 757 530',
  'M786 558 C825 533 865 521 906 510 C954 497 981 480 989 450 C994 427 994 406 1018 383 M1026 377 C1050 356 1080 346 1105 343 M1122 341 C1163 337 1201 345 1220 362 C1231 372 1229 381 1228 385 M1235 395 C1273 414 1310 410 1347 399 C1371 391 1393 383 1417 384',
  'M1409 394 C1374 396 1344 414 1305 416 C1271 419 1236 410 1219 400 C1205 391 1220 379 1207 369 C1179 346 1125 350 1082 366 M1075 369 C1042 382 1018 401 1010 427 C1003 451 1011 474 985 493 C963 510 925 518 889 529 M878 533 C837 547 798 566 783 585 C766 606 801 618 839 628',
  'M732 573 C721 590 731 608 755 622 C782 638 818 642 842 652 M850 655 C888 669 918 691 925 715 M927 723 C931 748 915 772 898 784 M890 790 L883 795 M839 628 C876 639 907 653 927 678 C943 697 949 719 945 739 C941 767 921 791 892 808'
];
const TRAIL_V_FIT = 'matrix(0.6975 0 0 0.6975 -12.49 -48.58)';  // pathways-mobile.svg is a 2x shot of a 448px phone
const TRAIL_V_EDGES = [
  'M200 474 C139 505 91 548 97 592 C102 651 161 676 225 698 C293 721 288 765 334 799 C365 823 407 818 427 856 C455 909 465 962 431 1008 C402 1048 353 1061 330 1112 C305 1175 278 1219 180 1242 C140 1251 100 1249 72 1247',
  'M246 477 C195 510 148 550 153 588 C158 633 202 650 264 672 C329 696 326 742 365 775 C385 791 401 795 423 795 M465 795 C515 789 531 767 553 729 C585 673 637 659 696 641 C752 623 770 597 755 567 C746 549 728 537 714 529',
  'M730 505 C779 525 811 565 812 599 C814 650 761 667 704 682 C641 699 618 716 596 757 C570 801 530 809 501 827 C460 855 488 894 531 929 C587 973 646 1006 648 1063 C652 1114 612 1146 572 1182 C526 1224 527 1255 589 1284',
  'M489 936 C496 991 476 1037 435 1068 C388 1102 374 1115 353 1164 C325 1222 282 1247 214 1262 C170 1272 110 1275 72 1274',
  'M489 936 C522 972 601 1007 604 1063 C607 1106 567 1136 529 1171 C463 1232 481 1281 563 1299'
];
const TRAIL_V_ACCENTS = 'M124 615 Q139 641 166 654 M178 661 L192 667 M301 738 L308 751 M540 792 L528 799 M778 568 Q788 586 787 603 M770 634 L761 641 M470 904 Q476 918 483 929 M421 1060 L413 1066 M634 1053 L635 1066 M245 1244 Q265 1237 280 1227 M515 1256 Q527 1273 550 1283';
const WALK_V = [
  'M297.2 533.9 L293.5 530.5 L289.8 527.1 L286 523.8 L282 520.9 L277.5 518.3 L273.1 515.7 L269.3 512.5 L266.2 508.6 L263 504.7 L259.3 501.6 L255.1 499.1 L250.6 497 L246 494.9 L241.5 492.8 L237.1 490.6 L232.9 488 L229.1 484.9 L225.6 481.5 L222 478 L218.1 474.8 L213.7 472.1 L209.2 469.5 L205.1 466.7 L201.8 463.3 L198.8 459.5 L195.7 455.7 L192.4 451.9 L188.9 448.2 L185.2 444.7 L181.3 441.6 L177.2 438.8 L172.8 436.2 L168.4 434 L163.8 431.9 L159.2 430 L154.5 428.1 L149.9 426.3 L145.2 424.5 L140.5 422.7 L135.9 420.8 L131.3 418.9 L126.7 416.9 L122.1 414.9 L117.6 412.8 L113.2 410.5 L108.9 408.2 L104.6 405.6 L100.6 402.7 L96.9 399.3 L93.9 395.3 L91.5 390.9 L89 386.5 L86.4 382.2 L83.5 378.2 L80.7 374.1 L78.5 370 L77.3 365.8 L77.5 361.3 L78.6 356.8 L80.1 352.1 L81.4 347.2 L82.4 342.2 L83.4 337.2 L84.9 332.5 L87.4 328.1 L90.5 324.1 L93.9 320.4 L97.5 316.9 L101.2 313.5 L104.9 310.2 L108.7 306.9 L112.6 303.8 L116.7 300.8 L120.8 298 L124.9 295.1 L129 292.3 L133.3 289.6 L137.5 287 L141.8 284.4 L143.1 283.4',
  'M297.2 533.9 L301.4 531.2 L305.7 528.6 L310 525.9 L314.3 523.4 L318.7 521.1 L323.3 519 L328 517 L332.6 515 L337.3 512.9 L341.9 510.8 L346.4 508.6 L350.8 506.1 L355.1 503.5 L359.4 500.6 L363.4 497.4 L367 493.5 L369.6 489 L371.4 483.9 L372.8 478.8 L374.5 473.9 L376.5 469.2 L378.5 464.7 L380.6 460.2 L383 455.8 L385.7 451.8 L388.9 448.2 L392.7 445.1 L396.6 442.1 L400.7 439.2 L404.8 436.3 L408.9 433.5 L413.1 431 L417.6 429.1 L422.4 428.1 L427.3 427.7 L432.3 427.1 L437 425.8 L441.7 424 L446.4 422.3 L451.2 420.6 L455.9 419 L460.7 417.4 L465.5 415.9 L470.3 414.4 L475.1 413 L479.9 411.5 L484.7 409.9 L489.4 408.1 L494.1 406.3 L498.7 404.4 L503.3 402.4 L507.8 400.2 L512.1 397.6 L516.3 394.9 L520.1 392 L523.3 388.7 L525.8 384.8 L527.6 380.4 L529.1 375.7 L530.6 370.9 L531.8 366.1 L532.6 361.5 L532.6 356.9 L531.5 352.4 L529.5 348 L527.1 343.5 L524.4 339.2 L521.4 335 L518.2 331.3 L514.6 327.8 L510.8 324.5 L506.8 321.4 L502.5 318.6 L497.9 316.2 L493 313.9 L491.1 312',
  'M297.2 533.9 L297.5 538.8 L297.8 543.8 L298.1 548.8 L298.6 553.8 L299.3 558.7 L300.3 563.6 L301.5 568.4 L302.8 573.2 L304.1 578.1 L305.4 582.9 L306.7 587.7 L307.8 592.6 L309.2 597.5 L311.1 602.5 L313.3 607.5 L315 612.5 L315.7 617.5 L315.5 622.5 L314.8 627.6 L313.8 632.7 L312.5 637.9 L310.9 643.1 L309 648 L306.8 652.8 L304.3 657.3 L301.6 661.6 L298.7 665.7 L295.5 669.7 L292.1 673.4 L288.6 677.1 L285.1 680.5 L281.4 683.8 L277.6 686.9 L273.6 689.9 L269.6 692.9 L265.7 696 L261.8 699.1 L257.9 702.3 L254.2 705.6 L250.5 708.9 L247 712.3 L243.6 715.9 L240.3 719.7 L237.3 723.7 L234.6 727.9 L232.1 732.2 L229.7 736.6 L227.5 741.1 L225.4 745.7 L223.4 750.3 L221.2 754.8 L219 759.3 L216.6 763.7 L214.1 768 L211.5 772.3 L208.7 776.4 L205.7 780.4 L202.5 784.1 L199.1 787.6 L195.7 790.8 L192.2 793.7 L188.6 796.6 L184.7 799.5 L180.5 802.3 L176.3 805 L171.9 807.5 L167.5 809.8 L162.9 812 L158.4 814 L153.7 815.8 L149 817.5 L144.2 819.1 L139.4 820.5 L134.6 821.8 L129.7 823.2 L124.9 824.7 L110 827.5 L95 829.5 L80 830.3 L65 830.6 L50 830.4 L40 830',
  'M297.2 533.9 L297.5 538.8 L297.8 543.8 L298.2 548.8 L299.1 553.5 L300.9 557.8 L303.7 561.5 L307 565.1 L310.1 569.1 L312.5 573.5 L314.8 578 L317.4 582.3 L320.5 586.1 L324.1 589.3 L328.3 591.9 L332.6 594.3 L336.8 597 L340.8 600.1 L344.6 603.4 L348.5 606.8 L352.4 610 L356.4 613 L360.5 616 L364.5 618.9 L368.4 621.9 L372.3 624.8 L376 627.7 L379.8 630.7 L383.5 633.8 L387.3 636.9 L391.1 640.1 L394.8 643.5 L398.5 646.9 L402.2 650.1 L406.1 653 L410.4 655.2 L414 657.4 L416.2 660.4 L417.1 664.5 L417.8 669.1 L419.1 673.9 L420.7 678.7 L422.1 683.6 L423.2 688.5 L423.6 693.6 L423.6 698.7 L423.1 703.9 L422.1 708.9 L420.7 713.8 L418.8 718.5 L416.6 723.1 L414 727.5 L411.1 731.9 L408 736.1 L404.6 740.2 L401.2 744 L397.7 747.7 L394.1 751.2 L390.4 754.7 L386.8 758.1 L383.1 761.5 L379.4 764.9 L375.6 768.3 L372 771.7 L368.4 775.2 L364.9 778.8 L361.6 782.6 L358.5 786.6 L355.6 790.6 L352.5 794.6 L348.9 798.1 L345 801.2 L341.5 804.4 L338.9 808.1 L337.7 812.4 L337.4 817.1 L337.8 822 L338.5 826.8 L339.8 831.1 L342.1 834.6 L345.6 837 L350 838.3 L355 838.8 L360.1 839.2 L365 840.3 L369.7 842.2 L374.1 844.6 L378.6 847 L383.2 849.3 L387.7 851.4 L389.3 851.9',
];
const TRAIL_ACCENTS = 'M343 415 l10 1 M457 393 l13 1 M555 439 l4 8 M600 516 l9 5 M674 452 l2 6 M742 495 l8 5 M861 520 l10 -3 M1000 412 l3 -8 M1088 341 l11 -2 M1250 399 l9 3 M1381 389 l10 -3 M745 619 l9 5 M811 645 l9 3 M947 723 l1 8 M910 794 l-6 4';
const TUFTS = [['t6c',115,332,0.9],['t12c',290,340.6,0.8],['t1c',480,350.9,0.8],['t6c',928,431.7,0.85],['t8c',1150,292.4,0.8],['t12c',1252,349.2,0.75],['t4c',1462,359.5,0.8],['t1c',688,569.3,0.85],['t8c',852,574.5,0.85],['t12c',505,490.2,0.85],['t3c',458,619.2,0.8],['t14c',102,749.9,0.85],['t5c',432,751.6,0.7],['t8c',1008,705.2,0.8],['t3c',1160,810.1,0.85],['t13c',1480,818.7,0.8],
  // along the trails: small grass just past an edge, stones on the trail
  ['s2',663,426,1.02],['s3',417,362,0.95],['s3',545,422,0.8],['s4',665,510,1.02],['s4',916,707,1.05],['t3c',794,634,0.64],['s4',1335,364,0.97],['t6c',1157,338,0.58],['t8c',1061,359,0.54],['t6c',951,488,0.5],['s5',838,491,0.92]];
const TSZ = { t1: [65, 60], t3: [60, 45], t4: [80, 50], t5: [190, 95], t6: [70, 60], t8: [110, 65], t10: [110, 50], t12: [95, 65], t13: [115, 50], t14: [100, 65], s1: [51, 29], s2: [38, 20], s3: [33, 16], s4: [22, 12], s5: [20, 12] };  // s*: stones cut from the tuft art
const DPATH_EXTRA = '';
const DLIGHT = '';
const GRASS = ['M67 379l-4-9 7 5 3-13 3 12 8-5 M87 380h16m-8-1l-2-4 4 2 2-5 2 5','M285 327l-3-8 6 4 3-12 3 12 7-5 M310 328h12m-5-1l-2-4 4 2 2-5 2 5','M431 303l-4-9 7 5 3-13 3 12 8-4 M451 304h12','M618 288l-4-8 7 4 2-11 4 11 7-4 M638 289h12m-4-1l-2-4 4 2 2-5 2 5','M858 270l-4-8 7 4 2-11 4 11 7-4 M878 271h12','M1110 265l-4-8 7 4 2-11 4 11 7-4 M1131 266h12','M1218 342l-4-8 7 4 2-11 4 11 7-4 M1239 343h12','M1462 366l-4-9 7 5 3-12 3 12 8-5 M1481 367h10','M91 565l-3-7 6 4 3-10 3 10 6-4 M111 565h16m-7 0l-3-4 4 2 2-5 3 5','M393 548l-3-7 6 4 3-10 3 10 6-4 M413 549h14','M1040 505l-3-7 6 4 3-10 3 10 6-4 M1060 506h14','M1447 571l-3-8 6 4 3-11 4 10 6-4 M1467 572h15','M495 465l-4-8 7 4 2-11 4 11 7-4 M515 466h12','M108 375q5-3 9 0m-1-2l3-3m-31 8l-3 2m206-37l4-2m107 21l3 2m555 12l3-3m251 132l4-3m-12 5l-3 2'];
const PENCIL = { stroke: INK, strokeWidth: 1.4, strokeLinejoin: 'round', strokeLinecap: 'round', fill: PAPER };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const nrm = (v) => { const d = Math.hypot(v[0], v[1]) || 1; return [v[0] / d, v[1] / d]; };
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const pt = (v) => v[0].toFixed(1) + ',' + v[1].toFixed(1);


class Landscape {
  state = { playing: null, w: window.innerWidth, hover: null, pinned: null };
  stuck = []; bull = null; tws = []; raf = 0; tok = 0; k = 1; ptr = ''; loc = { b: null, s: 0 }; off = { R: [0, 0] }; fl = null; lastShown = 'tree';
  p = { wv: 0, wo: 0, wm: 0, fx: 765, fy: 560.7, face: 1, bend: 0, sit: 0, walk: 0, phase: 0, gx: 0, gy: 0, haW: 0, haX: 0, haY: 0, hbW: 0, hbX: 0, hbY: 0, fing: 0, bow: 0, draw: 0, arw: 0, fo: 1, sitH: 28.8, lAx: 0, lBx: 0, lBy: 0, lBh: 0, wob: 0, cr: 0, af: 0, oA: 1, lAy: 0, lAr: 0, lAh: 0, oL: 1, apX: 0, apY: 0, apH: 0, oR: 1, nW: 0, cN: 1, dQ: 0, tr: 0, wk: 0, tilt: 0, cel: 0, cO: 0, dS: 0, dC: 0, dT: 0, bO: 1, hop: 0, hit: 0, ...DEC0 };

  constructor(root, topics, opts) {
    this.root = root; this.opts = opts; TOPICS = topics;
    this.H = {};
    TOPICS.forEach(t => {
      const id = t.id;
      this.H[id] = {
        enter: (e) => { if (e.pointerType === 'touch') return; this.hoverOn(id); },
        leave: (e) => { if (e.pointerType === 'touch') return; this.hoverOff(); },
        focus: () => { if (this.ptr === 'touch' || this.ptr === 'mouse') return; this.hoverOn(id); },
        blur: () => this.hoverOff(),
        down: (e) => { this.ptr = e.pointerType; },
        key: () => { this.ptr = 'key'; },
        click: () => this.clickT(id),
        open: () => { location.href = TOPICS.find(t => t.id === id).url; }
      };
    });
    this.layKey = this.state.w < 760 ? 'v' : 'h';
    this.resetAll(true);
  }

  mount() {
    this.loadArt();
    this.onRs = () => {
      const el = this.root, w = Math.max((el && el.getBoundingClientRect().width) || 0, document.documentElement.clientWidth || 0);
      if (!w) return;
      const nk = w < 760 ? 'v' : 'h';
      if (nk !== this.layKey) { this.layKey = nk; this.resetAll(); }
      if (Math.abs(w - this.state.w) > 1) this.setState({ w });
    };
    window.addEventListener('resize', this.onRs);
    const attach = () => {
      const el = this.root;
      if (!el) { this.atRaf = requestAnimationFrame(attach); return; }
      if (window.ResizeObserver) { this.ro = new ResizeObserver(this.onRs); this.ro.observe(el); }
      this.onRs();
    };
    attach();
    this.rsIv = setInterval(() => this.onRs(), 500);
    window.addEventListener('load', this.onRs);
    this.mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.onKey = (e) => {
      if (e.key === 'Escape') this.closeCard();
    };
    window.addEventListener('keydown', this.onKey);
  }
  componentWillUnmount() { this.ro && this.ro.disconnect(); cancelAnimationFrame(this.atRaf); clearInterval(this.rsIv); window.removeEventListener('resize', this.onRs); window.removeEventListener('load', this.onRs); cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.onKey); clearTimeout(this.ct); clearTimeout(this.wvTm); }

  lay() { return LAY[this.layKey]; }
  src(n) { return (this.art && this.art[n]) || ARTP + n + '.png'; }
  loadArt() {
    this.art = {};
    ['target', 'neuro', 'arm', 'tree', 'apple', 'bench'].concat([...new Set(TUFTS.concat(VTUFTS).map(t => t[0]))]).forEach(n => {
      fetch(ARTP + n + '.png').then(r => r.blob()).then(b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); })).then(u => { this.art[n] = u; this.draw(); }).catch(() => {});
    });
  }
  anc(id) { return this.lay().t[id].a; }

  // ---------- tween engine ----------
  tween(vals, dur, ease, onU, raw) {
    const p = this.p;
    if (!raw) dur *= this.k;
    if ('haX' in vals && p.haW < 0.01) { const r = this.rig(p); p.haX = r.raw[0]; p.haY = r.raw[1]; }
    if ('hbX' in vals && p.hbW < 0.01) { const r = this.rig(p); p.hbX = r.rbw[0]; p.hbY = r.rbw[1]; }
    const keys = Object.keys(vals);
    this.tws.forEach(t => {
      keys.forEach(k => { const i = t.keys.indexOf(k); if (i >= 0) { t.keys.splice(i, 1); t.from.splice(i, 1); t.to.splice(i, 1); } });
      if (!t.keys.length) { t.dead = true; t.res(); }
    });
    this.tws = this.tws.filter(t => !t.dead);
    return new Promise(res => {
      if (dur <= 0) { keys.forEach(k => { p[k] = vals[k]; }); onU && onU(1); this.draw(); res(); return; }
      this.tws.push({ keys, from: keys.map(k => p[k]), to: keys.map(k => vals[k]), t0: performance.now(), dur, ease, res, onU });
      this.kick();
    });
  }
  kick() {
    if (this.raf) return;
    const step = (now) => {
      this.raf = 0; clearTimeout(this.fb);
      const done = [];
      this.tws.forEach(t => {
        const u = Math.max(0, Math.min(1, (now - t.t0) / t.dur));
        const e = t.ease === 'lin' ? u : 0.5 - 0.5 * Math.cos(Math.PI * u);
        t.keys.forEach((k, i) => { this.p[k] = t.from[i] + (t.to[i] - t.from[i]) * e; });
        t.onU && t.onU(e);
        if (u >= 1) done.push(t);
      });
      this.tws = this.tws.filter(t => !done.includes(t));
      this.draw();
      done.forEach(t => t.res());
      if (this.tws.length) sched();
    };
    const sched = () => {
      const id = this.raf = requestAnimationFrame(step);
      clearTimeout(this.fb);
      this.fb = setTimeout(() => { if (this.raf === id) { cancelAnimationFrame(id); step(performance.now()); } }, 40);
    };
    sched();
  }
  async to(tok, vals, dur, ease, onU) { await this.tween(vals, dur, ease, onU); if (tok !== this.tok) throw CANCEL; }
  async wait(tok, ms) { const d = ms * this.k; if (d > 0) await new Promise(r => setTimeout(r, d)); if (tok !== this.tok) throw CANCEL; }

  // ---------- rig ----------
  ik(S, T, f, cons) {
    const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 0.01, L = 17;
    const dc = Math.min(d, 2 * L - 0.05), a = Math.acos(dc / (2 * L)), phi = Math.atan2(dy, dx);
    const e1 = [S[0] + L * Math.cos(phi + a), S[1] + L * Math.sin(phi + a)], e2 = [S[0] + L * Math.cos(phi - a), S[1] + L * Math.sin(phi - a)];
    const sc = cons ? (e => (dx * (e[1] - S[1]) - dy * (e[0] - S[0])) * f) : (e => e[1] * 0.5 - (e[0] - S[0]) * f);
    return { E: sc(e1) > sc(e2) ? e1 : e2, Hd: [S[0] + dc * dx / d, S[1] + dc * dy / d] };
  }
  ikLeg(Hp, F, f) {
    const dx = F[0] - Hp[0], dy = F[1] - Hp[1], d = Math.hypot(dx, dy) || 0.01, L = 18, dc = Math.min(d, 2 * L - 0.05);
    const a = Math.acos(dc / (2 * L)), phi = Math.atan2(dy, dx);
    const k1 = [Hp[0] + L * Math.cos(phi + a), Hp[1] + L * Math.sin(phi + a)], k2 = [Hp[0] + L * Math.cos(phi - a), Hp[1] + L * Math.sin(phi - a)];
    return (k1[0] - Hp[0]) * f > (k2[0] - Hp[0]) * f ? k1 : k2;
  }
  rig(p) {
    const f = Math.abs(p.face) < 0.15 ? (p.face < 0 ? -0.15 : 0.15) : p.face;
    const x = p.fx, y = p.fy - p.hop, b = p.bend * Math.PI / 180, sb = Math.sin(b), cb = Math.cos(b);
    const tdir = [sb * f, -cb], back = [-cb * Math.sign(f), -sb];
    const Hp = [0, -(36 + (p.sitH / Z - 36) * p.sit) + 20 * p.cr - 1.2 * p.walk * Math.cos(2 * p.phase)];
    const S = [Hp[0] + 28 * tdir[0], Hp[1] + 28 * tdir[1]];
    const C = [Hp[0] + 41 * tdir[0] + p.tilt * 2.4 * f + p.gx * 1.6, Hp[1] + 41 * tdir[1] + Math.abs(p.tilt) * 0.7 + p.gy * 0.8];
    const legs = [0, 1].map(i => {
      const ph = p.phase + (i ? Math.PI : 0);
      const th = (i ? -0.2 : 0.2) * (1 - p.walk) + 0.5 * p.walk * Math.sin(ph);
      const kb = 0.55 * p.walk * Math.max(0, Math.cos(ph));
      const K = [Hp[0] + 18 * Math.sin(th) * f, Hp[1] + 18 * Math.cos(th)];
      const F = [K[0] + 18 * Math.sin(th - kb) * f, Math.min(0, K[1] + 18 * Math.cos(th - kb))];
      const Ks = [Hp[0] + (17 - i * 2) * f, Hp[1] + 1], Fs = [Ks[0] + 2 * f, Math.min(0, Ks[1] + 19)];
      return [lerp(K, Ks, p.sit), lerp(F, Fs, p.sit)];
    });
    if (p.cr > 0.001) legs.forEach((l, i) => { const F = [(i ? -3.6 : 3.6) * f, 0]; l[0] = this.ikLeg(Hp, F, f); l[1] = F; });
    if (p.xl > 0.001) legs.forEach((l, i) => {  // cross-legged: knees up and forward, each shin tucked under the other knee so they cross
      l[0] = lerp(l[0], [Hp[0] + (i ? 9 : 16) * f, Hp[1] - 3], p.xl); l[1] = lerp(l[1], [Hp[0] + (i ? 15 : 5) * f, Hp[1] + 2], p.xl);
    });
    const sw = 6 * p.walk * Math.sin(p.phase);
    const sp0 = 13 * (1 - p.walk) + 4 * p.walk;
    const ra = lerp([S[0] + (sp0 - sw) * f, S[1] + 30], [S[0] + (17 + p.wo * 2.5) * f, S[1] - 16 - Math.abs(p.wo) * 1.5], p.wv * (1 - p.walk)), rb = [S[0] + (-sp0 + sw) * f, S[1] + 30];
    const loc = (wx, wy) => [(wx - x) / Z, (wy - y) / Z], w = (v) => [x + v[0] * Z, y + v[1] * Z];
    const A = this.ik(S, lerp(ra, loc(p.haX, p.haY), p.haW), f, true);
    const B = this.ik(S, lerp(rb, loc(p.hbX, p.hbY), p.hbW), f);
    return { f, Hp, S, C, tdir, back, legs, ra, rb, eA: A.E, hA: A.Hd, eB: B.E, hB: B.Hd, hAw: w(A.Hd), raw: w(ra), rbw: w(rb), Sw: w(S), Cw: w(C) };
  }
  drawFig(r, p) {
    let g = [];
    const pl = (pts, extra) => h('polyline', Object.assign({ points: pts.map(pt).join(' ') }, extra || {}));
    const { Hp, S, C, tdir, back, f } = r;
    const at = (t, b) => [Hp[0] + tdir[0] * t + back[0] * b, Hp[1] + tdir[1] * t + back[1] * b];
    const front = [-back[0], -back[1]];
    if (p.bow < 0.5) {
      const g0 = g; g = [];
      const top = at(62, 10), bot = at(2, 1), ctl = at(32, 22);
      g.push(h('path', { d: `M${pt(top)} Q${pt(ctl)} ${pt(bot)}`, stroke: '#4A4740', strokeWidth: 1.5 }));
      g.push(pl([top, bot], { strokeWidth: 0.6, stroke: '#5E5A52' }));
      const q0 = at(10, 6), q1 = at(31, 13), qu = nrm([q1[0] - q0[0], q1[1] - q0[1]]), qn = [-qu[1] * 3.6, qu[0] * 3.6];
      for (let i = 0; i < 2; i++) {
        const a1 = at(42 - i * 3, 11 + i * 6), a0 = at(30, 11 + i * 3.5);
        g.push(pl([a0, a1], { strokeWidth: 0.9 }));
        const au = nrm([a1[0] - a0[0], a1[1] - a0[1]]), an = [-au[1], au[0]];
        [3.2, -3.2].forEach(sd => g.push(h('polygon', { points: [a1, [a1[0] - au[0] * 3 + an[0] * sd, a1[1] - au[1] * 3 + an[1] * sd], [a1[0] - au[0] * 7 + an[0] * sd * 0.8, a1[1] - au[1] * 7 + an[1] * sd * 0.8], [a1[0] - au[0] * 5, a1[1] - au[1] * 5]].map(pt).join(' '), fill: '#B5AFA3', stroke: '#5E5A52', strokeWidth: 0.6 })));
      }
      g.push(h('polygon', { points: [[q0[0] + qn[0], q0[1] + qn[1]], [q1[0] + qn[0], q1[1] + qn[1]], [q1[0] - qn[0], q1[1] - qn[1]], [q0[0] - qn[0], q0[1] - qn[1]]].map(pt).join(' '), fill: '#DDD8CE', strokeWidth: 1.2 }));
      g.push(pl([[q0[0] + qn[0] * 0.3, q0[1] + qn[1] * 0.3], [q1[0] + qn[0] * 0.3, q1[1] + qn[1] * 0.3]], { strokeWidth: 0.5, stroke: '#8D877C' }));
      g.push(h('ellipse', { cx: q1[0], cy: q1[1], rx: 3.8, ry: 1.6, transform: `rotate(${(Math.atan2(qn[1], qn[0]) * 180 / Math.PI).toFixed(1)} ${pt(q1)})`, fill: '#C9C4B7', strokeWidth: 1 }));
      const gear = g; g = g0;
      if (p.gT > 0.001 && this.gearAt) {  // gear's foot (at(2,1)) slides to the bench spot while it tips 15 degrees
        const pv = at(2, 1), tl = [(this.gearAt[0] - p.fx) / Z, (this.gearAt[1] - p.fy + p.hop) / Z], tr = lerp(pv, tl, p.gT);
        g.push(h('g', { transform: `translate(${pt(tr)}) rotate(${(-15 * p.gT).toFixed(2)}) translate(${pt([-pv[0], -pv[1]])})` }, ...gear));
      } else g.push(...gear);
    }
    r.legs.forEach(l => g.push(pl([Hp, l[0], l[1]])));
    g.push(pl([Hp, [Hp[0] + tdir[0] * 30.5, Hp[1] + tdir[1] * 30.5]]));
    g.push(pl([S, r.eB, r.hB]));
    if (p.bow < 0.5 && p.gT < 0.05) g.push(pl([[S[0] + front[0] * 3.5, S[1] + 1], at(9, 3)], { stroke: '#4A4740', strokeWidth: 1.4 }));  // strap goes with the gear
    g.push(pl([S, r.eA, r.hA]));
    const hand = (Hd, E, op) => { const u = nrm([Hd[0] - E[0], Hd[1] - E[1]]); [-0.6, 0, 0.6].forEach(a => { const v = rot(u, a); g.push(pl([Hd, [Hd[0] + v[0] * 3, Hd[1] + v[1] * 3]], { strokeWidth: 1.1, opacity: op })); }); };
    if (p.wv < 0.3 && p.bow < 0.5 && p.fing < 0.05) { if (p.haW < 0.5) hand(r.hA, r.eA, 1); if (p.hbW < 0.5) hand(r.hB, r.eB, 1); }
    if (p.wv > 0.3 && p.haW < 0.5) {
      const A = r.hA, u = nrm([A[0] - r.eA[0], A[1] - r.eA[1]]);
      [-0.75, -0.25, 0.25, 0.7].forEach(a => { const v = rot(u, a); g.push(pl([A, [A[0] + v[0] * 4.2, A[1] + v[1] * 4.2]], { strokeWidth: 1.1, opacity: p.wv })); });
      g.push(pl([A, [A[0] + front[0] * 3.5, A[1] + 1.5]], { strokeWidth: 1.1, opacity: p.wv }));
      if (p.wm > 0.02) [5, 8.5].forEach(rr => g.push(h('path', { d: `M${pt([A[0] + f * (rr + 2), A[1] - rr * 0.9])} q${(f * rr * 0.45).toFixed(1)} ${(rr * 0.6).toFixed(1)} 0 ${(rr * 1.3).toFixed(1)}`, stroke: RUST, strokeWidth: 0.9, opacity: p.wm })));
    }
    g.push(h('circle', { cx: C[0], cy: C[1] - 1, r: 11.5, fill: PAPER }));
    const ex = Math.max(-1, Math.min(1, p.gx * 0.8 + f * 0.25));
    [-1, 1].forEach(sd => g.push(h('ellipse', { cx: C[0] + ex * 3.6 + sd * 2.9 * (1 - Math.abs(ex) * 0.3), cy: C[1] - 0.6 + p.gy * 3, rx: 1.05, ry: 1.75, fill: INK, stroke: 'none' })));
    if (p.bow >= 0.5) {
      const A = r.hA, u = nrm([A[0] - S[0], A[1] - S[1]]), n = [-u[1], u[0]];
      const e1 = [A[0] + n[0] * 17, A[1] + n[1] * 17], e2 = [A[0] - n[0] * 17, A[1] - n[1] * 17];
      const ctl = [A[0] + u[0] * 10, A[1] + u[1] * 10];
      const sp = lerp(A, r.hB, p.draw);
      g.push(h('path', { d: `M${pt(e1)} Q${pt(ctl)} ${pt(e2)}`, strokeWidth: 1.6 }));
      g.push(pl([e1, sp, e2], { strokeWidth: 0.7 }));
      if (p.arw > 0.5) {
        const tip = [A[0] + u[0] * 15, A[1] + u[1] * 15];
        g.push(pl([[sp[0] - u[0] * 2, sp[1] - u[1] * 2], tip], { strokeWidth: 1.1 }));
        g.push(pl([[tip[0] - u[0] * 4 + n[0] * 2.5, tip[1] - u[1] * 4 + n[1] * 2.5], tip, [tip[0] - u[0] * 4 - n[0] * 2.5, tip[1] - u[1] * 4 - n[1] * 2.5]], { strokeWidth: 1 }));
      }
    }
    if (p.fing > 0.05) {
      const A = r.hA, u = nrm([A[0] - r.eA[0], A[1] - r.eA[1]]);
      [-0.55, 0, 0.55].forEach(a => { const v = rot(u, a); g.push(pl([A, [A[0] + v[0] * 5, A[1] + v[1] * 5]], { strokeWidth: 1.2, opacity: p.fing })); });
    }
    return h('g', { transform: `translate(${p.fx.toFixed(1)} ${(p.fy - p.hop).toFixed(1)}) scale(${Z})`, stroke: INK, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none', opacity: p.fo }, ...g);
  }
  sprite(name, cx, cy, w, hh, r, op) {
    return h('image', { href: this.src(name), x: cx - w / 2, y: cy - hh / 2, width: w, height: hh, opacity: op, transform: `rotate(${r.toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})` });
  }
  extras(id, p) {
    const s = SC[id], ax = s.a[0], ay = s.a[1];
    if (id === 'bubble') {
      const [x, y, w, hh] = s.crop;
      return [h('image', { href: this.src('arm'), x: x - ax, y: y - ay, width: w, height: hh, opacity: p.bO, transform: `rotate(${p.nW.toFixed(2)} ${566 - ax} ${250 - ay})` })];
    }
    return [];
  }
  landscape() {
    const L = this.lay(), p = this.p, r = this.rig(p);
    const kids = [], hits = [], pad = this.layKey === 'v' ? 16 : 0;  // phone: scenes render at ~0.65 scale, so widen the tap area
    if (this.layKey === 'h') kids.push(h('g', { transform: TRAIL_FIT, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' },
      h('g', { stroke: '#777267', strokeWidth: 1.15, opacity: 0.85 }, ...TRAIL_EDGES.map(d => h('path', { d }))),
      h('path', { d: TRAIL_ACCENTS, stroke: '#938c7c', strokeWidth: 0.65, opacity: 0.65 })));
    else kids.push(h('g', { transform: TRAIL_V_FIT, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' },
      h('g', { stroke: '#514b40', strokeWidth: 1.65 }, ...TRAIL_V_EDGES.map(d => h('path', { d }))),
      h('path', { d: TRAIL_V_ACCENTS, stroke: '#a89a83', strokeWidth: 0.8, opacity: 0.65 })));
    (this.layKey === 'h' ? TUFTS : VTUFTS).forEach(([n, bx, by, k]) => { const [w, hh] = TSZ[n] || TSZ[n.slice(0, -1)]; kids.push(h('image', { href: this.src(n), x: bx - w * k / 2, y: by - hh * k * 0.85, width: w * k, height: hh * k })); });
    TOPICS.forEach(t => {
      const tt = L.t[t.id], s = SC[t.id], Hn = this.H[t.id];
      const [x, y, w, hh] = s.crop, lx = x - s.a[0], ly = y - s.a[1];
      kids.push(h('g', { transform: `translate(${tt.a[0]} ${tt.a[1]})` },
        s.img ? h('image', { href: this.src(s.img), x: lx, y: ly, width: w, height: hh, opacity: t.id === 'bubble' ? p.bO : 1 }) : null,
        ...this.extras(t.id, p)));
      hits.push(h('rect', { x: tt.a[0] + lx - pad, y: tt.a[1] + ly - pad, width: w + 2 * pad, height: hh + 2 * pad, fill: 'transparent', style: { cursor: 'pointer' }, onPointerDown: Hn.down, onClick: Hn.click }));
    });
    kids.push(this.drawFig(r, p));
    this.overlays(kids, p);
    const arrow = ({ s: S0, e: E0, hgt }, t) => {
      const pos = [S0[0] + (E0[0] - S0[0]) * t, S0[1] + (E0[1] - S0[1]) * t - hgt * 4 * t * (1 - t)];
      const dir = nrm([E0[0] - S0[0], E0[1] - S0[1] - hgt * 4 * (1 - 2 * t)]), n = [-dir[1], dir[0]];
      const len = t >= 1 ? 16 : 22, tail = [pos[0] - dir[0] * len, pos[1] - dir[1] * len];
      const parts = [h('line', { x1: tail[0], y1: tail[1], x2: pos[0], y2: pos[1] }),
        h('path', { d: `M${pt([tail[0] + n[0] * 3 - dir[0] * 4, tail[1] + n[1] * 3 - dir[1] * 4])} L${pt(tail)} L${pt([tail[0] - n[0] * 3 - dir[0] * 4, tail[1] - n[1] * 3 - dir[1] * 4])}` })];  // fletching vanes sweep back from the shaft
      if (t < 1) parts.push(h('path', { d: `M${pt([pos[0] - dir[0] * 5 + n[0] * 3, pos[1] - dir[1] * 5 + n[1] * 3])} L${pt(pos)} L${pt([pos[0] - dir[0] * 5 - n[0] * 3, pos[1] - dir[1] * 5 - n[1] * 3])}` }));
      return h('g', { stroke: INK, strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', opacity: p.oA }, ...parts);
    };
    this.stuck.forEach(a => kids.push(arrow(a, 1)));
    if (p.af > 0 && this.fl) kids.push(arrow(this.fl, Math.min(1, p.af)));
    if (p.hit > 0.01 && this.bull) {
      const [bx, by] = this.bull;
      kids.push(h('g', { stroke: RUST, strokeWidth: 1.4, strokeLinecap: 'round', opacity: p.hit }, ...[0, 1, 2, 3, 4, 5].map(i => {
        const a = i * Math.PI / 3 + 0.3, r0 = 8 + 3 * p.hit, r1 = r0 + 5;
        return h('line', { x1: bx + Math.cos(a) * r0, y1: by + Math.sin(a) * r0, x2: bx + Math.cos(a) * r1, y2: by + Math.sin(a) * r1 });
      })));
    }
    const ap = p.apH ? [r.hAw[0] + this.off.R[0], r.hAw[1] + this.off.R[1]] : [p.apX, p.apY];
    kids.push(this.sprite('apple', ap[0], ap[1], 24, 24, 0, p.oR));
    if (p.dQ > 0.01) kids.push(h('text', { x: p.fx + 16, y: p.fy - 106 - p.sit * 8, fontFamily: "'Instrument Sans', Arial, sans-serif", fontSize: 30, fill: '#4A4740', opacity: p.dQ }, '?'));
    return h('svg', { viewBox: `0 ${L.y0} ${L.w} ${L.h}`, onPointerMove: this.onPM, onPointerLeave: this.onPL, role: 'img', 'aria-label': 'Hand-drawn landscape: a stick figure at the centre of four research scenes', style: { width: '100%', height: 'auto', display: 'block', overflow: 'visible', touchAction: 'manipulation' } },
      // fixed 3-child order: the positional patcher never swaps the tap rects mid-tap, and the art (figure, apple) can't swallow a tap
      h('rect', { x: 0, y: L.y0, width: L.w, height: L.h, fill: 'transparent', onClick: () => this.closeCard() }),
      h('g', { style: { pointerEvents: 'none' } }, ...kids),
      h('g', {}, ...hits));
  }

  overlays(kids, p) {
    if (p.pan < 0.01) return;
    const A = this.anc('bench'), dv = this.lay().t.bench.dec, ox = A[0] + dv[0], oy = A[1] + dv[1], sx = A[0] + dv[2], sy = A[1] + dv[3];
    const ink = { stroke: '#7A746A', strokeWidth: 1.1, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
    const L = (pts) => h('polyline', { points: pts.map(q => q.join(',')).join(' ') });
    const tick = (x, y, op) => h('path', { d: `M${x} ${y} l3 3.5 l6 -8`, stroke: RUST, strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', opacity: op });
    const icon = (dx, op, ch) => h('g', Object.assign({ transform: `translate(${sx + dx} ${sy})`, opacity: op * 0.85 }, ink), ...ch);
    const out = [], list = [];
    ['what', 'where', 'when', 'how'].forEach((w, i) => {
      const y = oy + 18 + i * 23;
      list.push(h('rect', Object.assign({ x: ox, y: y - 12, width: 13, height: 13, rx: 2 }, ink, { strokeWidth: 1.4 })));
      list.push(h('text', { x: ox + 21, y: y + 1, fontFamily: "'Instrument Sans', Arial, sans-serif", fontSize: 20, fill: SEPIA }, w));
      list.push(h('g', { transform: `translate(${ox + 1.5} ${y - 8}) scale(1.3) translate(${-ox - 1.5} ${-y + 8})` }, tick(ox + 1.5, y - 8, p['ck' + (i + 1)])));
    });
    const STAND = [h('circle', { cx: 0, cy: -26, r: 4 }), L([[0, -22], [0, -10]]), L([[-4, 0], [0, -10], [4, 0]]), L([[-5, -13], [0, -19], [5, -13]])];
    const CHAIR = [L([[-12, -9], [12, -9]]), L([[-10, -9], [-10, 0]]), L([[10, -9], [10, 0]]), L([[11, -9], [13, -20]]), L([[3, -10], [4, -22]]), h('circle', { cx: 4, cy: -26, r: 4 }), L([[3, -10], [-5, -10], [-6, 0]]), L([[4, -19], [-1, -13]])];
    const CROSS = [L([[-14, -9], [14, -9]]), L([[-12, -9], [-12, 0]]), L([[12, -9], [12, 0]]), h('circle', { cx: 2, cy: -28, r: 4 }), L([[2, -24], [2, -10]]),
      L([[2, -10], [11, -13], [5, -9]]), L([[2, -10], [7, -12.5], [12, -9.5]]), L([[2, -19], [7, -14]]), L([[-6, -9], [-10, -27]]), L([[-4, -9], [-6, -19]])];
    // what: stand vs sit
    if (p.dS > 0.01 || p.dC > 0.01) out.push(icon(24, p.dS, STAND), icon(-24, p.dC, CHAIR), tick(sx - 28, sy - 42, p.dT * p.dC));
    // where: three spots on a little bench, a highlight hops between them
    if (p.wS > 0.01) {
      out.push(icon(0, p.wS, [L([[-34, -12], [34, -12]]), L([[-34, -24], [34, -24]]), L([[-32, -24], [-32, -12]]), L([[32, -24], [32, -12]]), L([[-30, -12], [-31, 0]]), L([[30, -12], [31, 0]]),
        ...[-22, 0, 22].map(x => h('circle', { cx: x, cy: -16, r: 2 }))]));
      const hx = sx - 22 + 22 * p.wH;
      out.push(h('circle', { cx: hx, cy: sy - 16, r: 5.5, stroke: RUST, strokeWidth: 1.4, fill: 'none', opacity: p.wS }), tick(hx - 4, sy - 40, p.wT));
    }
    // when: a clock whose hand sweeps, then stops
    if (p.tS > 0.01) {
      const cy = -18, a = p.tA * Math.PI / 180;
      out.push(icon(0, p.tS, [h('circle', { cx: 0, cy, r: 15 }), L([[0, cy - 15], [0, cy - 18]]), L([[-3, cy - 19], [3, cy - 19]]),
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => { const b = k * Math.PI / 6, r0 = k % 3 ? 13 : 11.5; return L([[Math.sin(b) * r0, cy - Math.cos(b) * r0], [Math.sin(b) * 15, cy - Math.cos(b) * 15]]); }),
        h('line', { x1: 0, y1: cy, x2: Math.sin(a) * 11, y2: cy - Math.cos(a) * 11, strokeWidth: 1.5 })]), tick(sx + 18, sy - 42, p.tT));
    }
    // how: sit normally vs gear off and cross-legged
    if (p.hS > 0.01) out.push(icon(-24, p.hS * p.hN, CHAIR), icon(24, p.hS, CROSS), tick(sx + 20, sy - 46, p.hT));
    kids.push(h('g', { opacity: p.pan }, ...list, h('g', { transform: `translate(${sx} ${sy}) scale(1.5) translate(${-sx} ${-sy})` }, ...out)));
  }

  // ---------- state helpers ----------
  M(id, x, y) { const A = this.anc(id), s = SC[id]; return [A[0] + x - s.a[0], A[1] + y - s.a[1]]; }
  resetItems() {
    const p = this.p, r = this.anc('tree');
    Object.assign(p, { af: 0, apX: r[0] - 35, apY: r[1] - 111, apH: 0, dQ: 0, nW: 0, bow: 0, hit: 0 });
    this.stuck = [];
  }
  resetAll(silent) {
    this.tok++;
    this.tws.forEach(t => t.res()); this.tws = [];
    const hub = this.lay().hub;
    Object.assign(this.p, { wv: 0, wo: 0, wm: 0, fx: hub[0], fy: hub[1], face: 1, bend: 0, sit: 0, walk: 0, gx: 0, gy: 0, haW: 0, hbW: 0, fing: 0, draw: 0, arw: 0, fo: 1, oL: 1, oR: 1, tilt: 0, cel: 0, cO: 0, dS: 0, dC: 0, dT: 0, bO: 1, hop: 0, hit: 0, ...DEC0 });
    this.loc = { b: null, s: 0 }; this.ploc = null;
    this.resetItems();
    if (!silent) this.setState({ hover: null, pinned: null, playing: null });  // port fix: the cancelled go() no longer clears playing (prototype bug)
  }
  grab(w) {
    const r = this.rig(this.p), p = this.p, H = r.hAw;
    this.off.R = [p.apX - H[0], p.apY - H[1]]; p.apH = 1;
  }

  async walkTo(tok, x, y) {
    const p = this.p, sx = p.fx, sy = p.fy, d = Math.hypot(x - sx, y - sy);
    if (d < 0.5) return;
    const ph0 = p.phase, fc = Math.sign(x - sx) || Math.sign(p.face), ha = [p.haX, p.haY], hb = [p.hbX, p.hbY];
    p.wk = 0;
    await this.to(tok, { wk: 1 }, Math.max(350, d / 170 * 1000), 'io', (e) => {
      p.fx = sx + (x - sx) * e; p.fy = sy + (y - sy) * e;
      p.haX = ha[0] + (x - sx) * e; p.haY = ha[1] + (y - sy) * e; p.hbX = hb[0] + (x - sx) * e; p.hbY = hb[1] + (y - sy) * e;
      p.phase = ph0 + d * e * 0.09; p.walk = Math.min(1, e * 6, (1 - e) * 6); p.face += (fc - p.face) * 0.3;
    });
    p.walk = 0; p.face = fc;
  }
  ensurePaths() {
    if (this.dp && this.dpFor === this.layKey) return this.dp;
    const hub = this.lay().hub;
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
    document.body.appendChild(svg);
    const polys = (this.layKey === 'h' ? WALK : WALK_V).map(d => { const el = document.createElementNS(ns, 'path'); el.setAttribute('d', d); svg.appendChild(el); const L = el.getTotalLength(), out = []; for (let l = 0; l <= L; l += 4) { const q = el.getPointAtLength(l); out.push([q.x, q.y]); } return out; });
    svg.remove();
    const near = (v) => { let b = { pi: 0, si: 0, d: 1e9 }; polys.forEach((P, pi) => P.forEach((q, si) => { const d = Math.hypot(q[0] - v[0], q[1] - v[1]); if (d < b.d) b = { pi, si, d }; })); return b; };
    const J = polys.map(P => { let b = 0, bd = 1e9; P.forEach((q, si) => { const d = Math.hypot(q[0] - hub[0], q[1] - hub[1]); if (d < bd) { bd = d; b = si; } }); return b; });
    this.dpFor = this.layKey; return (this.dp = { polys, near, J });
  }
  async travelD(tok, id) {
    const p = this.p, dp = this.ensurePaths(), A = this.anc(id);
    const from = this.ploc || dp.near([p.fx, p.fy]), to = dp.near(A);
    const pts = [[p.fx, p.fy]], meta = [from];
    const run = (pi, a, b) => { const st = a <= b ? 1 : -1; for (let i = a; i !== b + st; i += st) { pts.push(dp.polys[pi][i]); meta.push({ pi, si: i }); } };
    if (from.pi === to.pi) run(from.pi, from.si, to.si); else { run(from.pi, from.si, dp.J[from.pi]); run(to.pi, dp.J[to.pi], to.si); }
    pts.push([A[0], A[1]]); meta.push(to);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1];
    if (total < 1) { this.loc = { b: id, s: 1 }; this.ploc = to; return; }
    const dur = Math.min(3200, Math.max(500, total / 260 * 1000)), ph0 = p.phase;
    p.tr = 0; p.gx = 0; p.gy = 0;
    this.loc = { b: id, s: 0.5 };
    let j = 0;
    await this.to(tok, { tr: 1 }, dur, 'io', (e) => {
      const dd = e * total;
      while (j < cum.length - 2 && cum[j + 1] < dd) j++;
      while (j > 0 && cum[j] > dd) j--;
      const seg = (cum[j + 1] - cum[j]) || 1, u = Math.min(1, (dd - cum[j]) / seg);
      const q = lerp(pts[j], pts[j + 1], u), dx = pts[j + 1][0] - pts[j][0];
      p.fx = q[0]; p.fy = q[1];
      if (Math.abs(dx) > 0.3) p.face += ((dx > 0 ? 1 : -1) - p.face) * 0.25;
      p.phase = ph0 + dd * 0.09; p.walk = Math.min(1, dd / 14, (total - dd) / 14);
      this.ploc = meta[j + (u > 0.5 ? 1 : 0)];
    });
    p.face = Math.sign(p.face) || 1; p.walk = 0;
    this.loc = { b: id, s: 1 }; this.ploc = to;
  }
  async neutral(tok) {
    const b = this.loc.s === 1 ? this.loc.b : null;
    this.tween({ oR: b === 'tree' ? 0 : 1, oA: b === 'target' ? 0 : 1 }, 200, 'io', null, true);
    await this.to(tok, { wv: 0, wo: 0, wm: 0, sit: 0, cr: 0, wob: 0, bend: 0, haW: 0, hbW: 0, draw: 0, fing: 0, arw: 0, dQ: 0, nW: 0, gx: 0, gy: 0, tilt: 0, cO: 0, dS: 0, dC: 0, dT: 0, bO: 1, hop: 0, hit: 0, ...DEC0 }, 420);
    this.p.cel = 0;
    this.p.bow = 0;
    if (b === 'tree' || b === 'target') { this.resetItems(); this.tween({ oR: 1, oA: 1 }, 260, 'io', null, true); }
  }
  async go(id) {
    const tok = ++this.tok;
    this.setState({ playing: id });
    const reduced = !!(this.mq && this.mq.matches);
    try {
      if (reduced) { await this.tween({ fo: 0 }, 160, 'io', null, true); this.k = 0; }
      else this.k = 1 / (1);
      await this.neutral(tok);
      if (this.loc.s === 1) { const A = this.anc(this.loc.b); await this.walkTo(tok, A[0], A[1]); }
      if (!(this.loc.b === id && this.loc.s === 1)) await this.travelD(tok, id);
      await this['sc_' + id](tok, this.anc(id));
    } catch (e) { if (e !== CANCEL) console.error(e); }
    finally { if (tok === this.tok) { this.setState(s => ({ playing: null, pinned: s.pinned === id && this.ptr !== 'touch' ? null : s.pinned, hover: s.hover === id ? null : s.hover })); } if (reduced && tok === this.tok) { this.k = 1; this.tween({ fo: 1 }, 220, 'io', null, true); } }
  }

  // ---------- scene scripts ----------
  async sc_target(tok, [ax, ay]) {
    const p = this.p, sc = SC.target, T = [ax + sc.c[0] - sc.a[0], ay + sc.c[1] - sc.a[1]];
    const B = this.bull = [T[0] + 5, T[1] - 4];
    // target face is an ellipse ~20 wide x 26 tall around the bullseye; try 1 lands in the outer ring, try 2 the inner
    const a1 = Math.random() * 2 * Math.PI, a2 = a1 + 1 + Math.random() * (2 * Math.PI - 2);  // a2 at least 1 rad from a1 so the arrows don't stack
    const onFace = (a, k) => [B[0] + Math.cos(a) * 20 * k, B[1] + Math.sin(a) * 26 * k];
    const hits = [onFace(a1, 0.7 + 0.15 * Math.random()), onFace(a2, 0.35 + 0.15 * Math.random()), B];
    p.af = 0; p.oA = 1; this.stuck = [];
    await this.to(tok, { face: -1, gx: -0.8, gy: -0.3 }, 260);
    await this.wait(tok, 200);
    const S = this.rig(p).Sw;
    await this.to(tok, { haW: 1, haX: S[0] + 12, haY: S[1] + 2, gx: 0.6 }, 280);
    p.bow = 1;
    await this.to(tok, { haX: S[0] - 19, haY: S[1] + 17, gx: -1, gy: -0.3 }, 280);
    const aim = (v, ms) => this.to(tok, { haX: S[0] + v[0] * 37, haY: S[1] + v[1] * 37, hbX: S[0] + v[0] * 4, hbY: S[1] + v[1] * 4 - 4 }, ms);
    for (let i = 0; i < 3; i++) {
      const E = hits[i], u = nrm([E[0] - S[0], E[1] - S[1]]), u1 = rot(u, i ? 0.08 : 0.17);
      await this.to(tok, { haX: S[0] + u1[0] * 37, haY: S[1] + u1[1] * 37, hbW: 1, hbX: S[0] + u1[0] * 32, hbY: S[1] + u1[1] * 32 }, 420);
      p.arw = 1;
      await this.to(tok, { hbX: S[0] + u1[0] * 4, hbY: S[1] + u1[1] * 4 - 4, draw: 1 }, 400);
      await this.wait(tok, i ? 220 : 420);
      if (i === 0) { await aim(rot(u, -0.06), 440); await this.wait(tok, 280); }  // the first try hesitates; later ones aim straight in
      await aim(u, i ? 360 : 520);
      await this.wait(tok, i ? 380 : 650);
      const H = this.rig(p).hAw;
      this.fl = { s: [H[0] + u[0] * 18, H[1] + u[1] * 18], e: E, hgt: 8 };
      p.arw = 0; p.af = 0.001;
      await this.to(tok, { draw: 0 }, 90);
      await this.to(tok, { af: 1 }, 360, 'lin');
      this.stuck.push(this.fl); p.af = 0;
      await this.wait(tok, i < 2 ? 450 : 200);  // a look at where it landed
    }
    // bullseye: bow up, fist up, two hops; hand targets are world points, so they rise with the hop
    const up = { haX: S[0] - 8, haY: S[1] - 40, hbX: S[0] + 20, hbY: S[1] - 50 };
    await this.to(tok, Object.assign({ hit: 1, gy: -0.7 }, up), 300);
    for (let j = 0; j < 2; j++) {
      await this.to(tok, { hop: 8, haY: up.haY - 8, hbY: up.hbY - 8 }, 170);
      await this.to(tok, { hop: 0, haY: up.haY, hbY: up.hbY }, 170);
    }
    await this.wait(tok, 250);
    await this.to(tok, { hit: 0, hbW: 0, haX: S[0] - 10, haY: S[1] + 31, gy: 0 }, 450);
  }
  async sc_tree(tok, [ax, ay]) {
    await this.to(tok, { face: -1, gx: -0.5, gy: -1 }, 250);
    await this.to(tok, { haW: 1, haX: ax - 33, haY: ay - 104, bend: 6, fing: 1 }, 720);  // change from prototype: apple 12 higher with the tree
    await this.wait(tok, 160);
    this.grab('R');
    await this.to(tok, { fing: 0 }, 200);
    await this.to(tok, { haX: ax - 14, haY: ay - 50, bend: 0, gx: -0.4, gy: 0.4 }, 760);
    await this.wait(tok, 200);
  }
  async sc_bubble(tok, [ax, ay]) {
    await this.to(tok, { face: 1, gx: -0.1, gy: -1 }, 300);
    await this.wait(tok, 200);
    for (let i = 0; i < 2; i++) { await this.to(tok, { nW: 6 }, 260); await this.to(tok, { nW: -3 }, 260); }
    await this.to(tok, { nW: 0 }, 200);
    await this.to(tok, { bO: 0.35 }, 450);
    await this.wait(tok, 380);
    await this.to(tok, { wv: 1, gx: 0.4, gy: -0.6 }, 380);
    this.tween({ wm: 1 }, 200, 'io', null, true);
    for (const v of [1, -1, 1, -1, 1, 0]) await this.to(tok, { wo: v }, 190);
    this.tween({ wm: 0 }, 260, 'io', null, true);
    await this.to(tok, { wv: 0, gx: 0, gy: 0, bO: 0 }, 480);
    await this.wait(tok, 500);
    await this.to(tok, { bO: 1 }, 600);
  }
  async sc_bench(tok, [ax, ay]) {
    const p = this.p, spot = Math.floor(Math.random() * 3);  // where: left, middle or right of the seat
    await this.to(tok, { face: -1, gx: -0.4, gy: -0.6, tilt: 1, pan: 1 }, 300);
    // step-1 what: stand or sit
    await this.to(tok, { dS: 1, dC: 1, gy: -0.8 }, 540);
    await this.to(tok, { gx: -0.9 }, 480);
    await this.wait(tok, 300);
    await this.to(tok, { gx: 0.4 }, 540);
    await this.wait(tok, 420);
    await this.to(tok, { dT: 1, ck1: 1, gx: -0.6 }, 360);
    await this.wait(tok, 450);
    await this.to(tok, { dS: 0 }, 390);
    await this.to(tok, { dC: 0, dT: 0 }, 390);
    // step-2 where: highlight hops across the seat, settles on the chosen spot
    await this.to(tok, { wS: 1, wH: 1 }, 450);
    for (const v of [0, 2, 1, spot]) { await this.to(tok, { wH: v }, 345); await this.wait(tok, 180); }
    await this.to(tok, { wT: 1, ck2: 1 }, 360);
    await this.wait(tok, 600);
    await this.to(tok, { wS: 0, wT: 0, tilt: 0, gy: 0.2 }, 420);
    await this.walkTo(tok, ax + [-135, -97, -60][spot], ay);
    await this.to(tok, { face: 1, gx: 0.2, gy: -0.7 }, 360);
    // step-3 when: the clock runs, stops, and that is the moment to sit
    await this.to(tok, { tS: 1, tA: 0 }, 390);
    await this.to(tok, { tA: 540 + Math.random() * 300 }, 1650, 'lin');
    await this.wait(tok, 330);
    await this.to(tok, { tT: 1, ck3: 1 }, 360);
    await this.wait(tok, 600);
    await this.to(tok, { tS: 0, tT: 0 }, 420);
    // step-4 how: normal or cross-legged with the gear off; always cross-legged
    await this.to(tok, { hS: 1, hN: 1 }, 450);
    await this.wait(tok, 975);
    await this.to(tok, { hT: 1, ck4: 1 }, 360);
    await this.wait(tok, 375);
    await this.to(tok, { hN: 0 }, 390);
    await this.wait(tok, 450);
    await this.to(tok, { hS: 0, hT: 0 }, 420);
    // step-5 gear off: hand to the quiver, lift it round and prop it upright on the seat behind the figure
    this.gearAt = [p.fx - 18, p.fy - 46];  // seat height: hips sit at fy - sitH
    const grip = () => {  // world point of the quiver's grip, carried along with the gear's own transform
      const r = this.rig(p), at = (t, b) => [r.Hp[0] + r.tdir[0] * t + r.back[0] * b, r.Hp[1] + r.tdir[1] * t + r.back[1] * b];
      const pv = at(2, 1), g0 = at(36, 12), tl = [(this.gearAt[0] - p.fx) / Z, (this.gearAt[1] - p.fy) / Z], tr = lerp(pv, tl, p.gT);
      const th = -15 * p.gT * Math.PI / 180, d = [g0[0] - pv[0], g0[1] - pv[1]];
      return [p.fx + (tr[0] + d[0] * Math.cos(th) - d[1] * Math.sin(th)) * Z, p.fy + (tr[1] + d[0] * Math.sin(th) + d[1] * Math.cos(th)) * Z];
    };
    const q0 = grip();
    await this.to(tok, { haW: 1, haX: q0[0], haY: q0[1], gx: -0.7, gy: -0.3 }, 420);
    await this.to(tok, { gT: 1 }, 760, 'io', () => { const q = grip(); p.haX = q[0]; p.haY = q[1]; });
    await this.wait(tok, 150);
    await this.to(tok, { haW: 0, gx: 0.2, gy: 0 }, 360);
    // step-6 sit, then cross the legs
    p.sitH = 47;
    await this.to(tok, { sit: 1 }, 560);
    await this.to(tok, { xl: 1 }, 420);
    await this.wait(tok, 300);
  }

  // ---------- interaction ----------
  onPM = (e) => {
    if (e.pointerType === 'touch' || this.state.playing || this.state.hover) return;
    const svg = e.currentTarget, m = svg.getScreenCTM && svg.getScreenCTM();
    if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), C = this.rig(this.p).Cw;
    const dx = q.x - C[0], dy = q.y - C[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
    this.tween({ gx: dx / d * k, gy: dy / d * k }, 160, 'io', null, true);
  };
  onPL = () => { if (!this.state.playing && !this.state.hover) this.tween({ gx: 0, gy: 0 }, 300, 'io', null, true); };
  onPE = (e) => { if (e.pointerType !== 'touch') this.wave(); };
  async wave() {
    const p = this.p, now = performance.now();
    if (this.state.playing || p.wv < 0.9 || this.wvT > now) return;
    this.wvT = now + 2600;
    this.tween({ wm: 1 }, 200, 'io', null, true);
    for (const v of [1, -1, 1, -1, 1, 0]) await this.tween({ wo: v }, 170, 'io', null, true);
    this.tween({ wm: 0 }, 300, 'io', null, true);
  }
  gazeTo(id) {
    const p = this.p;
    if (!id) { this.tween({ gx: 0, gy: 0 }, 260, 'io', null, true); return; }
    const C = this.rig(p).Cw, a = this.anc(id), s = SC[id];
    const v = nrm([a[0] + s.c[0] - s.a[0] - C[0], a[1] + s.c[1] - s.a[1] - C[1]]);
    this.tween({ gx: v[0], gy: v[1] }, 240, 'io', null, true);
  }
  hoverOn(id) { clearTimeout(this.ct); if (this.state.hover !== id) this.setState({ hover: id }); this.gazeTo(id); }
  hoverOff() { clearTimeout(this.ct); this.ct = setTimeout(() => { this.setState({ hover: null }); if (!this.tws.length) this.gazeTo(this.state.pinned && this.loc.b !== this.state.pinned ? this.state.pinned : null); }, 380); }
  clickT(id) {
    clearTimeout(this.ct);
    this.setState({ pinned: this.ptr === 'touch' ? id : null, hover: null });  // touch: play at once, keep a mini card up for the Explore link
    this.go(id);
  }
  closeCard() { clearTimeout(this.ct); if (this.state.pinned || this.state.hover) this.setState({ pinned: null, hover: null }); }

  // ---------- port: React's setState/render replaced ----------
  setState(o) { Object.assign(this.state, typeof o === 'function' ? o(this.state) : o); this.draw(); }
  draw() {
    if (!this.svgHost) return;  // React ignores updates before mount
    const node = this.landscape();
    this.svgEl = patch(this.svgHost, this.svgEl, this.vnode, node); this.vnode = node;
    this.syncChrome();
  }
  syncChrome() {
    // DC renderVals() home part (DC 1095–1123): label underline/aria and preview card position/content
    const st = this.state, L = this.lay();
    const want = st.hover || st.pinned, mini = this.ptr === 'touch', shown = st.playing && !mini ? (want && want !== st.playing ? want : null) : want;
    if (shown) this.lastShown = shown;
    this.labels.forEach(b => { const id = b.dataset.scene, tt = L.t[id], on = shown === id;
      const r = tt.lab[2] === 'r';  // right-anchored labels can't run off a narrow phone
      b.style.left = r ? 'auto' : (tt.lab[0] / L.w * 100) + '%'; b.style.right = r ? ((L.w - tt.lab[0]) / L.w * 100) + '%' : 'auto'; b.style.top = ((tt.lab[1] - L.y0) / L.h * 100) + '%';
      b.setAttribute('aria-expanded', on); b.classList.toggle('on', on); });
    if (this.hint) this.hint.classList.add('in-row');  // hint sits in the row under the drawing, clear of every scene
    const ct = TOPICS.find(t => t.id === this.lastShown), c = this.card, compact = this.layKey === 'h' && st.w < 1100;
    c.inert = !shown || !ct || !ct.title;  // invisible card stays out of the tab order and screen-reader view
    if (!ct || !ct.title) { c.style.opacity = 0; c.style.pointerEvents = 'none'; return; }
    let pos;
    c.classList.toggle('mini', mini);
    if (this.layKey === 'v') pos = { position: 'fixed', left: '12px', right: 'auto', top: 'auto', bottom: '12px', width: 'auto' };
    else { const [cx, cy, ax, ay] = L.t[this.lastShown].card, pc = v => v.toFixed(2) + '%';
      pos = { position: 'absolute', left: ax === 'l' ? pc(cx / L.w * 100) : 'auto', right: ax === 'r' ? pc((L.w - cx) / L.w * 100) : 'auto',
              top: ay === 't' ? pc((cy - L.y0) / L.h * 100) : 'auto', bottom: ay === 'b' ? pc((L.y0 + L.h - cy) / L.h * 100) : 'auto', width: 'clamp(240px, 25cqw, 380px)' }; }
    Object.assign(c.style, pos, { opacity: shown ? 1 : 0, transform: shown ? 'translateY(0)' : 'translateY(6px)', pointerEvents: shown ? 'auto' : 'none' });
    c.hidden = false;
    c.querySelector('h3').textContent = ct.title; c.setAttribute('aria-label', ct.title);
    c.querySelector('.q').textContent = ct.q; c.querySelector('.q').style.display = this.layKey === 'v' ? 'block' : 'none';
    c.querySelector('.d').textContent = ct.d; c.querySelector('.d').style.display = compact ? 'none' : '-webkit-box';
    c.querySelector('.watch').textContent = this.loc.b === ct.id && this.loc.s === 1 ? '↻ Replay the scene' : '▸ Watch the scene';
    c.querySelector('.explore').href = ct.url;
  }
}

const root = document.querySelector('.land');
if (root) {
  // two topic pages on one scene would stack labels; the first (lower order) keeps it
  const byScene = {}; root.querySelectorAll('.scene-label').forEach(b => { if (byScene[b.dataset.scene]) { b.remove(); return; } byScene[b.dataset.scene] = { id: b.dataset.scene, title: b.textContent.trim(),
    q: b.dataset.q, d: b.dataset.d, url: b.dataset.url }; });
  // all four scenes always draw; a scene without a topic page has empty text and no label
  const topics = ['tree', 'target', 'bench', 'bubble'].map(id => byScene[id] || { id, title: '', q: '', d: '', url: '#' });
  const L = new Landscape(root, topics, {});
  L.svgHost = root.querySelector('.land-svg'); L.card = root.querySelector('.land-card'); L.labels = [...root.querySelectorAll('.scene-label')]; L.hint = root.querySelector('.land-hint');
  L.labels.forEach(b => { const H = L.H[b.dataset.scene];
    b.onclick = H.click; b.onpointerenter = H.enter; b.onpointerleave = H.leave; b.onpointerdown = H.down; b.onkeydown = H.key; b.onfocus = H.focus; b.onblur = H.blur; });
  L.card.onpointerenter = e => { if (e.pointerType !== 'touch') clearTimeout(L.ct); };
  L.card.onpointerleave = e => { if (e.pointerType !== 'touch') L.hoverOff(); };
  L.card.querySelector('.close').onclick = () => L.closeCard();
  L.card.querySelector('.watch').onclick = () => { const id = L.lastShown; L.setState({ pinned: null, hover: null }); L.go(id); };
  L.mount(); L.draw(); window.__landscape = L;
}
})();
