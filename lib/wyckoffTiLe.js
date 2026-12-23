// TEP SINH TU DONG boi: node engine/dich-vu/kiemWyckoffTiLe.mjs --xuat (23/12/2026). KHONG sua tay.
// Ti le ba kich ban LOAI TRU NHAU (cong lai xap xi 100%). Moi khoang [thap, cao] = hai giai doan 2014-2021 va 2022-2026; n = so lan dem cua tung giai doan.
// Do rong vung = (dinh - day) / day. Doi chung di ngau nhien cho gan dung cac so nay (xem script): day la hinh hoc, khong phai loi the du doan.
export const SO_MA = 385;
// [ten nhom, tu, duoi muc]
export const NHOM_RONG = [["hep", 0, 0.2], ["vua", 0.2, 0.35], ["rong", 0.35, Infinity]];
export const nhomRong = (bienDo) => NHOM_RONG.find(([, a, b]) => bienDo >= a && bienDo < b)?.[0] ?? NHOM_RONG[0][0];
export const moTaNhom = { hep: "hẹp (dưới 20%)", vua: "vừa (20–35%)", rong: "rộng (từ 35%)" };
// Sau khi VUA THOAT vung, 120 phien: toi = cham dich mot be cao truoc; gia = dong cua di het sang dau kia; lung = chua toi dau.
export const SAU_THOAT = {
  len: {
    tich: {
      hep: {
        toi: [68, 81],
        lung: [2, 12],
        gia: [17, 20],
        n: [131, 123]
      },
      vua: {
        toi: [63, 74],
        lung: [13, 22],
        gia: [13, 15],
        n: [156, 157]
      },
      rong: {
        toi: [43, 68],
        lung: [29, 50],
        gia: [3, 7],
        n: [179, 221]
      }
    },
    phan: {
      hep: {
        toi: [70, 80],
        lung: [5, 6],
        gia: [15, 24],
        n: [441, 261]
      },
      vua: {
        toi: [62, 80],
        lung: [9, 17],
        gia: [11, 21],
        n: [412, 244]
      },
      rong: {
        toi: [52, 74],
        lung: [22, 31],
        gia: [4, 17],
        n: [215, 83]
      }
    }
  },
  xuong: {
    tich: {
      hep: {
        toi: [70, 71],
        lung: [5, 6],
        gia: [24, 24],
        n: [108, 139]
      },
      vua: {
        toi: [55, 58],
        lung: [21, 22],
        gia: [21, 24],
        n: [102, 145]
      },
      rong: {
        toi: [16, 36],
        lung: [54, 79],
        gia: [5, 10],
        n: [43, 102]
      }
    },
    phan: {
      hep: {
        toi: [49, 59],
        lung: [12, 20],
        gia: [21, 40],
        n: [134, 175]
      },
      vua: {
        toi: [35, 50],
        lung: [33, 36],
        gia: [17, 29],
        n: [185, 297]
      },
      rong: {
        toi: [8, 28],
        lung: [65, 76],
        gia: [7, 16],
        n: [102, 201]
      }
    }
  }
};
// Gia con TRONG vung, theo vi tri 1/3, 60 phien.
export const TRONG_VUNG = {
  tich: {
    duoi: {
      hep: {
        len: [18, 20],
        ngang: [15, 17],
        xuong: [64, 67],
        n: [198, 230]
      },
      vua: {
        len: [12, 17],
        ngang: [26, 28],
        xuong: [57, 60],
        n: [238, 252]
      },
      rong: {
        len: [5, 14],
        ngang: [45, 50],
        xuong: [36, 50],
        n: [124, 195]
      }
    },
    giua: {
      hep: {
        len: [41, 41],
        ngang: [19, 20],
        xuong: [39, 40],
        n: [283, 334]
      },
      vua: {
        len: [37, 39],
        ngang: [30, 34],
        xuong: [27, 34],
        n: [362, 400]
      },
      rong: {
        len: [24, 36],
        ngang: [55, 56],
        xuong: [9, 20],
        n: [245, 367]
      }
    },
    tren: {
      hep: {
        len: [63, 67],
        ngang: [15, 15],
        xuong: [18, 22],
        n: [327, 423]
      },
      vua: {
        len: [63, 64],
        ngang: [21, 24],
        xuong: [12, 16],
        n: [473, 535]
      },
      rong: {
        len: [58, 64],
        ngang: [33, 36],
        xuong: [3, 6],
        n: [283, 374]
      }
    }
  },
  phan: {
    duoi: {
      hep: {
        len: [17, 27],
        ngang: [14, 16],
        xuong: [57, 69],
        n: [576, 572]
      },
      vua: {
        len: [12, 23],
        ngang: [21, 21],
        xuong: [57, 67],
        n: [681, 711]
      },
      rong: {
        len: [7, 13],
        ngang: [27, 39],
        xuong: [48, 66],
        n: [393, 414]
      }
    },
    giua: {
      hep: {
        len: [35, 49],
        ngang: [17, 21],
        xuong: [34, 44],
        n: [527, 439]
      },
      vua: {
        len: [26, 43],
        ngang: [28, 33],
        xuong: [29, 41],
        n: [642, 575]
      },
      rong: {
        len: [16, 28],
        ngang: [40, 54],
        xuong: [17, 44],
        n: [394, 315]
      }
    },
    tren: {
      hep: {
        len: [56, 70],
        ngang: [12, 18],
        xuong: [18, 26],
        n: [425, 309]
      },
      vua: {
        len: [58, 65],
        ngang: [20, 23],
        xuong: [12, 22],
        n: [487, 387]
      },
      rong: {
        len: [49, 61],
        ngang: [32, 33],
        xuong: [6, 18],
        n: [304, 182]
      }
    }
  }
};
