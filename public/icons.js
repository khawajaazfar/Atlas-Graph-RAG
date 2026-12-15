const paths={
 network:"M12 6v4m-7 6v-4h14v4M10 2h4v4h-4zM2 16h6v5H2zM16 16h6v5h-6z",
 upload:"M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6",download:"M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5",
 file:"M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h6",
 book:"M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
 expand:"M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
 fit:"M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M12 12h.1",
 plus:"M4 12h16M12 4v16",minus:"M4 12h16",close:"M5 5l14 14M19 5 5 19",
 help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.83Q12 12 12 14M12 17v.1",
 key:"M14 14a6 6 0 1 0-4-4L3 17v4h4v-3h3v-2zM16 7h.1",
 lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
 spark:"M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6m-3-3h6",
 person:"M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 6 0 0 1 16 0",
 place:"M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
 org:"M2 21h20M5 17V9m5 8V9m4 8V9m5 8V9M2 7l10-5 10 5z",
 project:"M2 6h8l2 3h10v11H2zM2 12h20",
 tool:"M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10",
 term:"M3 3h9l9 9-9 9-9-9zM8 8h.1",
 message:"M4 4h16v13H9l-5 4zM8 9h8m-8 4h5",
 link:"M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2"
};
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
