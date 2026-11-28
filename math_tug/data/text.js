// 與 data/text.json 同步，來源 copy/text_draft.json（MD5 788a38321304aa1c713daf3d48337906）。請改來源後重新產生本檔。
window.MT_TEXT = {
  "meta": {
    "lang": "zh-Hant",
    "audience": "國小學生（老師帶全班操作）",
    "status": "draft",
    "placeholders": "{team} 隊名、{monster} 怪物名、{n} 數字、{name} 學生名、{score} 分數、{time} 秒數、{date} 日期、{element} 屬性",
    "note": "怪物 id 依咪咪清單；龍的確切檔名等 flydragon_src 到齊再核對；細項 id 等 PLAN.md 定案再對齊；2026-11-28 依使用者補充規則加 teams 點點分隊、紅史萊姆進化、龍系最終進化、summon 召喚陣、mix 題型"
  },
  "title": {
    "id": "t1",
    "title": "怪物的數學大拔河賽",
    "tagline": "算得快，繩子就往你這邊跑！"
  },
  "title_candidates": [
    {
      "id": "t1",
      "title": "怪物的數學大拔河賽",
      "tagline": "算得快，繩子就往你這邊跑！"
    },
    {
      "id": "t2",
      "title": "算力大拔河",
      "tagline": "一題一拉，誰的腦袋最有力？"
    },
    {
      "id": "t3",
      "title": "數學怪獸拉拉隊",
      "tagline": "答對一題，怪物就用力一拉！"
    }
  ],
  "teams": {
    "note": "兩隊都是藍色史萊姆，頭上點點顏色分隊；點點色等美術定，先用黃／綠避開藍紅史萊姆",
    "left": "黃點點隊",
    "right": "綠點點隊",
    "left_short": "黃點隊",
    "right_short": "綠點隊",
    "dot_hint": "看頭上的點點，找到自己的隊伍！",
    "alt": {
      "left": "閃電點點隊",
      "right": "星星點點隊"
    }
  },
  "mode_select": {
    "title": "老師，請選今天的比賽",
    "subtitle": "選好題型和模式，按「開始比賽」就出發！",
    "operation_label": "題型",
    "operations": {
      "add_sub": {
        "button": "加減法",
        "desc": "從簡單的加法開始，一路挑戰到四位數加減。",
        "modes": {
          "add_1d": {
            "button": "個位數加法",
            "desc": "像 3＋5 這樣的題目，適合剛學加法的小朋友。"
          },
          "addsub_2d": {
            "button": "二位數加減",
            "desc": "像 47＋28、63－19，練習進位和借位。"
          },
          "addsub_3d": {
            "button": "三位數加減",
            "desc": "像 356＋287，數字變大要算得更仔細。"
          },
          "addsub_4d": {
            "button": "四位數加減",
            "desc": "像 4825－1679，給高手的大數字挑戰。"
          },
          "add_adv": {
            "button": "進階加法",
            "desc": "從個位對個位開始，答對累積經驗會升級，題目跟著變難。"
          }
        }
      },
      "mul": {
        "button": "乘法",
        "desc": "從九九乘法開始，慢慢挑戰更大的乘法。",
        "modes": {
          "mul_1d": {
            "button": "個位數乘法",
            "desc": "九九乘法大考驗，看誰背得最熟！"
          },
          "mul_2d": {
            "button": "十位數乘法",
            "desc": "像 23×4、30×6，練習把十位和個位分開算。"
          },
          "mul_1x3": {
            "button": "個位×三位數乘法",
            "desc": "像 7×248，一步一步乘，別漏掉進位。"
          },
          "mul_adv": {
            "button": "進階乘法",
            "desc": "從個位對個位開始，答對累積經驗會升級，題目跟著變難。"
          }
        }
      },
      "mix": {
        "button": "加減乘混合",
        "desc": "加、減、乘全部混在一起出，最終進化是龍系怪物！",
        "note": "依使用者補充規則加入；細項等 PLAN 定"
      }
    },
    "mode_label": "難度",
    "modes": {
      "normal": {
        "button": "一般模式",
        "desc": "題目難度固定，答對就把繩子往自己這邊拉。"
      },
      "advanced": {
        "button": "進階模式",
        "desc": "從個位對個位開始，答對累積經驗會升級，升級時怪物先抬頭再進化。"
      }
    },
    "options": {
      "monster_pick": "選擇出戰怪物",
      "random_monster": "隨機怪物",
      "match_time": "比賽時間",
      "match_time_unit": "分鐘",
      "no_limit": "不限時",
      "win_distance": "獲勝距離",
      "win_distance_hint": "繩子中間的標記被拉過幾格就獲勝",
      "distance_unit": "格",
      "async_note": "兩隊各自出題、各答各的，答對馬上換下一題，比誰快！"
    },
    "start_button": "開始比賽",
    "back_button": "回上一頁",
    "hint": "小提醒：比賽中可以按暫停，讓大家喘口氣喔。",
    "players": {
      "label": "參賽組數",
      "one": {
        "button": "1 組（電腦隊代打）",
        "desc": "一組學生挑戰電腦隊"
      },
      "two": {
        "button": "2 組對戰",
        "desc": "兩組學生對戰"
      }
    },
    "setup_title": "比賽設定",
    "reset_evolve": {
      "button": "重置進化",
      "confirm_title": "確定要重置嗎？",
      "confirm_body": "兩隊的怪物都會變回 5 隻藍史萊姆，名單會保留。",
      "confirm_yes": "確定重置",
      "confirm_no": "取消",
      "done": "已重置，大家回到藍史萊姆囉！"
    }
  },
  "countdown": {
    "1": "1",
    "2": "2",
    "3": "3",
    "ready": "兩隊準備，抓緊繩子！",
    "go": "拔河開始！",
    "pause": "暫停一下，喝口水～",
    "resume": "繼續拔！"
  },
  "correct": [
    "答對了！用力拉～",
    "好厲害，一拉就前進！",
    "腦袋超靈光！",
    "又快又準，帥！",
    "漂亮！繩子往你們這邊跑了！",
    "就是這樣，再來一題！"
  ],
  "wrong": [
    "差一點點，再想想！",
    "沒關係，下一題拉回來！",
    "慢慢算，會更準喔。",
    "哎呀，繩子滑了一下！",
    "深呼吸，你可以的！",
    "看清楚數字再出手！"
  ],
  "evolve": {
    "monsters": {
      "slime_blue": "咕嚕咕嚕～藍史萊姆準備好了！",
      "slime_red": "噗嚕噗嚕～紅史萊姆熱起來了！",
      "wyvern_ground": "地面飛龍站穩腳步，準備好了！",
      "wyvern_fly": "翅膀張開！二足飛龍飛上天了！"
    },
    "dragons": {
      "fire_dragon": {
        "element": "火",
        "line": "火之力覺醒！火龍噴出熱熱的火焰！"
      },
      "ice_dragon": {
        "element": "冰",
        "line": "冰之力覺醒！冰龍閃閃發亮！"
      },
      "wood_dragon": {
        "element": "木",
        "line": "木之力覺醒！木龍長出新葉子！"
      },
      "earth_dragon": {
        "element": "土",
        "line": "土之力覺醒！土龍站得像山一樣穩！"
      },
      "light_dragon": {
        "element": "光",
        "line": "光之力覺醒！光龍照亮整個賽場！"
      },
      "dark_dragon": {
        "element": "暗",
        "line": "暗之力覺醒！暗龍的眼睛亮起來了！"
      }
    },
    "chain": {
      "note": "主線：藍史萊姆→紅史萊姆→地面飛龍→二足飛龍→龍（龍只在加減乘混合題）",
      "order": [
        "slime_blue",
        "slime_red",
        "wyvern_ground",
        "wyvern_fly",
        "{element}_dragon"
      ],
      "steps": {
        "slime_red": {
          "look_up": "藍史萊姆抬起頭，身體開始發燙……",
          "evolve": "變身！藍史萊姆進化成紅史萊姆了！",
          "lines": [
            "咕嚕！我變紅了，力量變大了！",
            "變重了，誰都拉不動我！",
            "下一場也交給我吧！"
          ]
        },
        "wyvern_ground": {
          "look_up": "紅史萊姆抬起頭，背上冒出小小的角……",
          "evolve": "進化！紅史萊姆變成地面飛龍了！",
          "lines": [
            "四隻腳踩得穩穩的，看我拉！",
            "變重了，對面拉不動我！"
          ]
        },
        "wyvern_fly": {
          "look_up": "地面飛龍抬起頭，翅膀抖了兩下……",
          "evolve": "進化！地面飛龍張開翅膀，變成二足飛龍了！",
          "lines": [
            "飛起來了！從天上用力拉！",
            "翅膀一拍，力量更大了！"
          ]
        },
        "dragon": {
          "look_up": "二足飛龍抬頭望向天空，風開始轉起來了……",
          "evolve": "最終進化！變成{element}龍了！",
          "only": "mix",
          "lines": [
            "吼——！龍族降臨！",
            "我的力量，來自大家答對的每一題！",
            "吼——！龍族降臨！召喚陣準備好了！"
          ],
          "template": "{element}之力覺醒！龍族出擊！"
        }
      },
      "choose": "這場贏了！選一隻夥伴進化！",
      "done": "{monster}進化完成，變得更有力、更穩重！",
      "stat_up": "力量變大了！重量變重了！",
      "skip": "先不進化，保留到下次",
      "generic_lines": [
        "我感覺到新的力量了！",
        "變重了，腳步站得好穩！",
        "看我的新樣子，用力拉！"
      ],
      "look_up": "{monster}抬起頭……好像有什麼事要發生了！",
      "evolve": "{monster}進化了！變得更有力、更穩了！",
      "select": {
        "note": "第一次固定隊長進化；之後可選隊長再進化或指定隊員",
        "first_title": "第一次進化！隊長帶頭變強！",
        "first_auto": "隊長 {name} 開始進化！",
        "title": "這場贏了！要讓誰進化？",
        "captain_option": "隊長再進化",
        "member_option": "{n} 號隊員進化",
        "member_option_named": "{n} 號 {name} 進化",
        "maxed": "已經是最終型態了",
        "confirm": "就決定是你了！",
        "captain_label": "隊長",
        "member_label": "{n} 號"
      },
      "limits": {
        "member_max": "{n} 號已經是二足飛龍，隊員最多只能進化到這裡囉！",
        "member_max_short": "已達上限",
        "captain_only_dragon": "只有隊長可以變成龍喔！",
        "one_dragon": "每隊最多一隻龍，你們已經有龍了！",
        "mode_max": "這個模式最多進化到二足飛龍，想看龍要選「加減乘混合」！"
      }
    },
    "backup": {
      "note": "後備角色，暫不上場",
      "mimic": "喀嚓！寶箱打開，精神滿滿！",
      "zombie": "嗚啊～殭屍睡醒了，精神超好！",
      "skeleton": "喀啦喀啦，骨頭全部組好了！"
    },
    "honor": {
      "title": "榮譽章",
      "badge": "★榮譽",
      "text": "{team}全員都已滿階，這場勝利換來一枚榮譽章！",
      "count": "榮譽章 ×{n}",
      "cert_line": "本隊獲得榮譽章 {n} 枚"
    }
  },
  "victory": {
    "win_title": "{team}獲勝！",
    "cheers": [
      "耶！我們贏了！",
      "全員跳起來！太棒了！",
      "大家的努力全部算數！",
      "勝利是我們的！"
    ],
    "lose_side": "好可惜！下次一定拉回來！"
  },
  "certificate": {
    "title": "怪物的數學大拔河賽　獎狀",
    "titles_by_type": {
      "champion": "拔河冠軍獎",
      "fastest": "閃電快算獎",
      "accurate": "神準答題獎",
      "comeback": "逆轉勝利獎",
      "effort": "努力不懈獎"
    },
    "body": "{team}（{names}）在怪物的數學大拔河賽中表現優異，特頒此狀，以資鼓勵。",
    "fields": {
      "team": "隊伍",
      "mode": "題型與難度",
      "score": "得分",
      "correct_count": "答對題數",
      "wrong_count": "答錯題數",
      "accuracy": "答對率",
      "avg_time": "平均每題時間",
      "fastest_time": "最快一題",
      "date": "日期",
      "teacher": "老師簽名",
      "roster": "隊伍名單"
    },
    "issuer": "怪物的數學大拔河賽　評審團",
    "time_table": {
      "title": "每題用時一覽",
      "columns": {
        "no": "第幾題",
        "question": "題目",
        "result": "對錯",
        "time": "花費秒數"
      },
      "correct": "答對",
      "wrong": "答錯",
      "subtitle": "{team}每一題的作答時間",
      "time_format": "{time} 秒"
    },
    "roster_line": "{names}",
    "wrong_list": {
      "title": "答錯的題目",
      "columns": {
        "no": "第幾題",
        "question": "題目",
        "your_answer": "寫的答案",
        "correct_answer": "正確答案",
        "time": "花費秒數"
      },
      "empty": "全部答對，沒有錯題！"
    },
    "summary": {
      "total": "共答 {n} 題",
      "correct": "答對 {n} 題",
      "wrong": "答錯 {n} 題",
      "avg": "平均每題 {time} 秒"
    },
    "awards": {
      "note": "獲獎條件為建議，門檻數值等 PLAN／小力定",
      "champion": {
        "title": "拔河冠軍獎",
        "condition": "比賽獲勝的隊伍",
        "text": "團結合作，把勝利拉回家！"
      },
      "fastest": {
        "title": "閃電快算獎",
        "condition": "平均每題作答時間最短",
        "text": "出手又快又準，像閃電一樣！"
      },
      "accurate": {
        "title": "神準答題獎",
        "condition": "答對率最高（建議 90% 以上）",
        "text": "題題算得仔細，準確度滿分！"
      },
      "comeback": {
        "title": "逆轉勝利獎",
        "condition": "繩子曾落後過半，最後仍獲勝",
        "text": "落後也不放棄，漂亮大逆轉！"
      },
      "effort": {
        "title": "努力不懈獎",
        "condition": "沒有拿到其他獎項的隊伍",
        "text": "每一題都拚到最後，值得大聲鼓掌！"
      },
      "draw": {
        "title": "勢均力敵獎",
        "condition": "時間到時繩子剛好在正中間（兩隊都頒）",
        "text": "誰也不讓誰，兩隊都是好對手！"
      }
    },
    "perfect": {
      "title": "全對！",
      "text": "{team}全部答對，一題都沒錯，太厲害了！",
      "badge": "零失誤"
    },
    "detail_title": "每題作答明細",
    "print": "列印獎狀"
  },
  "review": {
    "title": "錯題小教室",
    "subtitle": "看看哪幾題讓繩子滑掉了",
    "columns": {
      "no": "第幾題",
      "question": "題目",
      "your_answer": "你的答案",
      "correct_answer": "正確答案",
      "time": "花費秒數"
    },
    "time_format": "{time} 秒",
    "no_mistakes": "一題都沒錯，太強了！",
    "slow_note": "這題想比較久，回家可以多練練。"
  },
  "result_page": {
    "winner": "獲勝隊伍：{team}",
    "score": "得分：{score}",
    "score_line": "{left} {lscore} ： {rscore} {right}",
    "replay": "再來一場",
    "change_mode": "換個模式",
    "home": "回到首頁",
    "winner_title": "本場冠軍",
    "score_label": "得分",
    "draw": {
      "title": "平手！",
      "subtitle": "兩隊一樣強，大家都拉得超棒！",
      "captain_lines": {
        "left": "好險！下次我們一定贏！",
        "right": "不分上下！再來一場決勝負！"
      }
    }
  },
  "level": {
    "level_up": "升到第 {n} 級！",
    "level_label": "等級 {n}",
    "next_level": "再答對 {n} 題升級"
  },
  "partners": {
    "cat_swordsman": "喵！貓劍士為你們加油！",
    "xiaolan": "小藍說：算得好，繼續衝！",
    "xiaomi": "小米說：哇～你們好厲害！",
    "block_tiger": "方塊虎吼一聲：再拉一把！"
  },
  "summon": {
    "note": "效果：增加我方隊友人數＋攻擊對手成員，使其放手 2 秒",
    "warning": "注意！{team}的龍在畫召喚陣！",
    "cast": "召喚陣，發動！",
    "cast_lines": [
      "{element}之陣，出現吧！召喚夥伴來幫忙！",
      "看我的召喚陣！新隊友加入拔河！",
      "召喚陣亮起來了，對面小心！"
    ],
    "hit_other": "{team}被召喚陣打到了，放手 2 秒！",
    "end": "召喚陣消失了，繼續拔河！",
    "by_element": {
      "fire": "火焰陣，燒起來！",
      "ice": "冰霜陣，凍住吧！",
      "wood": "藤葉陣，纏上去！",
      "earth": "岩土陣，晃一晃！",
      "light": "閃光陣，好刺眼！",
      "dark": "暗影陣，看不清！"
    },
    "end_lines": [
      "召喚陣的光慢慢暗下來了。",
      "圖案不見了，大家繼續算！",
      "呼～安全了，繩子抓緊！"
    ],
    "ally_join": "{team}多了新隊友，一起拉！",
    "ally_join_lines": [
      "援軍來了！大家一起拉！",
      "又多一隻怪物來幫忙！",
      "人多力量大，衝呀！"
    ],
    "hit_lines": [
      "哎呀！手滑了，放開繩子 2 秒！",
      "被閃到了，暫停 2 秒！",
      "快！趁現在用力拉！"
    ],
    "recover": "{team}重新抓住繩子了！",
    "recover_lines": [
      "抓好了！我們回來了！",
      "再握緊一點，繼續拉！"
    ],
    "allies": {
      "note": "龍召喚陣叫來的隊友，不是進化階",
      "boss_fairy": {
        "name": "森之精靈",
        "appear": "森之精靈來幫忙了！",
        "lines": [
          "森林的朋友，我來了！",
          "把光借給你們，一起拉！"
        ]
      },
      "boss_vine": {
        "name": "噬敵木藤",
        "appear": "噬敵木藤從地上長出來了！",
        "lines": [
          "藤蔓纏好繩子，交給我！",
          "嘶嘶～對面別想拉走！"
        ]
      }
    },
    "dragon_names": {
      "fire_dragon": "火焰龍",
      "ice_dragon": "冰龍",
      "wood_dragon": "木龍",
      "earth_dragon": "地龍",
      "light_dragon": "光龍",
      "dark_dragon": "暗黑龍"
    }
  },
  "stats": {
    "power": "力量",
    "weight": "體重",
    "power_hint": "力量越大，拉得越快",
    "weight_hint": "體重越重，越不容易被拉走"
  },
  "tense": {
    "note": "答錯時全員表情緊張＋鏡頭特寫",
    "lines": [
      "糟糕，繩子在滑……",
      "大家抓緊，別鬆手！",
      "咕嘟……好緊張……",
      "腳要站穩啊！"
    ]
  },
  "captain_rally": {
    "note": "答錯後，該隊下一次答對時，最前面的隊長冒對話泡泡",
    "main": "不要放棄！我們還有機會！",
    "variants": [
      "還沒結束！大家一起拉回來！",
      "剛剛沒關係，這題我們贏回來了！",
      "穩住！一題一題追上去！"
    ]
  },
  "roster": {
    "title": "輸入參賽同學的名字",
    "subtitle": "每隊 5 位，名字會印在獎狀上",
    "team_label": "{team}名單",
    "slot_label": "第 {n} 位",
    "placeholder": "輸入名字",
    "hint": "可以只寫名字或座號，最多 6 個字。",
    "missing": "還有名字沒填喔！",
    "missing_detail": "{team}還差 {n} 位同學",
    "skip_option": "沒填的用「隊員 {n}」代替",
    "clear": "清除重填",
    "confirm": "名單確定，開始比賽！",
    "back": "回上一頁",
    "default_name": "隊員 {n}"
  },
  "pace": {
    "next": "下一題！",
    "lines": [
      "下一題！",
      "繼續衝！",
      "快快快，下一題來了！",
      "手不要停！",
      "再一題！"
    ],
    "timeup": "時間到！",
    "close_race": "兩隊好接近，加油！",
    "far_ahead": "{team}遙遙領先！",
    "cheer": [
      "加油！",
      "穩住，慢慢算！",
      "你們做得到！"
    ],
    "catch_up": [
      "快追上了！",
      "差一點點，再拉一把！",
      "繩子回來了，繼續衝！"
    ],
    "last_question": "最後一題！",
    "last_question_lines": [
      "最後一題，決勝負！",
      "最後一題了，全力以赴！"
    ],
    "near_win": "{team}就差一步了！"
  },
  "dragon_entrance": {
    "note": "龍登場動畫：咆哮字幕＋絕招名稱",
    "fire_dragon": {
      "roar": "吼——！火焰燒起來吧！",
      "move": "烈焰大爆炎"
    },
    "ice_dragon": {
      "roar": "嗷——！全場結冰吧！",
      "move": "極光冰風暴"
    },
    "wood_dragon": {
      "roar": "吼——！森林聽我號令！",
      "move": "萬藤森林陣"
    },
    "earth_dragon": {
      "roar": "轟——！大地跟我一起搖！",
      "move": "山崩地裂震"
    },
    "light_dragon": {
      "roar": "嗷——！光芒照亮一切！",
      "move": "聖光流星雨"
    },
    "dark_dragon": {
      "roar": "吼——！黑夜降臨！",
      "move": "暗影漩渦斬"
    }
  },
  "special": {
    "note": "5 顆珠珠圈圈；連對 3 題可噴射，連對 5 題可放召喚陣",
    "gauge_label": "連對珠珠",
    "gauge_count": "{n}／5",
    "hint": "連續答對集珠珠！3 顆噴射，5 顆召喚陣！",
    "ready_breath": "珠珠 3 顆！可以噴射了！",
    "ready_summon": "珠珠集滿！召喚陣準備好了！",
    "breath": {
      "name": "噴射",
      "button": "噴射（3 顆）",
      "cast": "噴射發動！",
      "lines": [
        "呼——！吃我一招！",
        "衝啊！全力噴射！",
        "對面小心，噴過去了！"
      ]
    },
    "summon": {
      "name": "召喚陣",
      "button": "召喚陣（5 顆）",
      "cast": "召喚陣，發動！",
      "lines": [
        "5 顆珠珠全亮了，召喚陣出現！",
        "夥伴們，快來幫忙！"
      ]
    },
    "not_enough": "珠珠不夠喔！",
    "not_enough_breath": "還差 {n} 顆才能噴射",
    "not_enough_summon": "還差 {n} 顆才能放召喚陣",
    "reset": "珠珠歸零，再重新集一次吧！"
  },
  "dragon_select": {
    "note": "混合模式限定；只有隊長能成龍、每隊最多一隻；本隊學生六選一，選定後本場不能換；兩隊可選同一種",
    "title": "選擇你的龍",
    "subtitle": "一經選定，本場不可更換",
    "confirm": "決定",
    "locked": "已鎖定",
    "same_ok": "可與對手選同一種龍",
    "dragons": {
      "fire_dragon": {
        "name": "火焰龍",
        "power": "3.40",
        "weight": "2.85",
        "tag": "最強攻擊"
      },
      "earth_dragon": {
        "name": "地龍",
        "power": "2.65",
        "weight": "3.10",
        "tag": "最重"
      },
      "ice_dragon": {
        "name": "冰龍",
        "power": "2.80",
        "weight": "2.55",
        "tag": "攻勢略強"
      },
      "dark_dragon": {
        "name": "暗黑龍",
        "power": "3.00",
        "weight": "2.30",
        "tag": "強攻"
      },
      "light_dragon": {
        "name": "光龍",
        "power": "3.00",
        "weight": "2.20",
        "tag": "輕盈強攻"
      },
      "wood_dragon": {
        "name": "木龍",
        "power": "2.55",
        "weight": "2.40",
        "tag": "均衡"
      }
    },
    "timeout": "{n} 秒內未選擇，將由木龍出戰",
    "timeout_done": "時間到，木龍出戰"
  },
  "profiles": {
    "note": "點陣文字角色卡：名稱＋力量＋體重＋特性標籤；數值照 docs/CHARACTER_STATS.md，改數值時同步",
    "format": "{name}　力量 {power}　體重 {weight}　{tag}",
    "power_label": "力量",
    "weight_label": "體重",
    "slime_blue": {
      "name": "藍史萊姆",
      "power": "1.00",
      "weight": "1.00",
      "tag": "基準"
    },
    "slime_red": {
      "name": "紅史萊姆",
      "power": "1.35",
      "weight": "1.25",
      "tag": "穩健"
    },
    "wyvern_ground": {
      "name": "地面飛龍",
      "power": "1.70",
      "weight": "1.90",
      "tag": "守繩"
    },
    "wyvern_fly": {
      "name": "二足飛龍",
      "power": "2.15",
      "weight": "1.50",
      "tag": "快攻"
    },
    "wood_dragon": {
      "name": "木龍",
      "power": "2.55",
      "weight": "2.40",
      "tag": "均衡"
    },
    "earth_dragon": {
      "name": "地龍",
      "power": "2.65",
      "weight": "3.10",
      "tag": "最重"
    },
    "ice_dragon": {
      "name": "冰龍",
      "power": "2.80",
      "weight": "2.55",
      "tag": "攻勢略強"
    },
    "dark_dragon": {
      "name": "暗黑龍",
      "power": "3.00",
      "weight": "2.30",
      "tag": "強攻"
    },
    "light_dragon": {
      "name": "光龍",
      "power": "3.00",
      "weight": "2.20",
      "tag": "輕盈強攻"
    },
    "fire_dragon": {
      "name": "火焰龍",
      "power": "3.40",
      "weight": "2.85",
      "tag": "最強攻擊"
    }
  },
  "cpu": {
    "note": "1 組時由電腦隊代打另一隊",
    "team_name": "機器人隊",
    "team_short": "電腦隊",
    "intro": "機器人隊上線，請多指教！",
    "thinking": [
      "計算中……",
      "嗶嗶，思考中……",
      "讓我算一下……"
    ],
    "correct": [
      "嗶！答對了！",
      "運算完成，拉！",
      "數字難不倒我！"
    ],
    "wrong": [
      "錯誤……重新計算……",
      "嗶嗶？算錯了！",
      "系統當機了一下！"
    ],
    "win": "機器人隊獲勝！下次再來挑戰吧！",
    "lose": "你們贏了！機器人隊甘拜下風！"
  },
  "intro": {
    "note": "開場：鞠躬→主題畫面→老師設定框（怪物看 HUD）→按開始→怪物走到兩端就位→倒數",
    "bow": {
      "hint": "怪物選手上台！",
      "lines": [
        "大家好！",
        "請多指教！",
        "今天也要加油！"
      ]
    },
    "title_screen": {
      "title": "怪物的數學大拔河賽",
      "press_any": "按任意鍵繼續",
      "credit_label": "創意來源：",
      "credit_url": "https://www.facebook.com/devin2357"
    },
    "setup": {
      "watching": "老師，請設定比賽！",
      "start_button": "開始比賽"
    },
    "positioning": {
      "hint": "選手就位中……",
      "ready": "各就各位！"
    }
  },
  "match": {
    "final_rush": "最後衝刺！拉力大增！"
  },
  "streak": {
    "burst": {
      "banner": "{team}爆發啦！全力拉！",
      "captain_line": "大家一起用力，衝啊！"
    },
    "clash": {
      "banner": "兩隊爆發！拉鋸戰！"
    },
    "exhausted": {
      "banner": "{team}有點累了，加油撐住！",
      "recover_line": "答對了！力氣回來了！"
    }
  },
  "personalities": {
    "shy": {
      "name": "害羞",
      "badge": "🌸 害羞",
      "desc": "平常有點怕生愛躲起來，但拉繩子時會偷偷使出全力。",
      "intro": "那個……我是{name}（{monster}），力量 {power}、體重 {weight}。雖然有點害羞，但我會偷偷用力拉的！"
    },
    "naughty": {
      "name": "頑皮",
      "badge": "😜 頑皮",
      "desc": "最愛捉弄旁邊的夥伴，鬼點子多、反應超機靈！",
      "intro": "嘿嘿！我是{name}（{monster}），力量 {power}、體重 {weight}！等一下看我把對面拉得東倒西歪！"
    },
    "cute": {
      "name": "可愛",
      "badge": "💖 可愛",
      "desc": "軟綿綿又愛歪頭賣萌，是全隊最療癒的人氣王。",
      "intro": "哈囉～我是{name}（{monster}），力量 {power}、體重 {weight}！別看我軟綿綿的，拔河我超認真的喔！"
    },
    "lively": {
      "name": "活潑",
      "badge": "⚡ 活潑",
      "desc": "精力充沛總是跳個不停，一聽到開賽就衝第一！",
      "intro": "耶！我是{name}（{monster}），力量 {power}、體重 {weight}！我活力滿滿，準備好全力衝刺啦！"
    },
    "brave": {
      "name": "勇敢",
      "badge": "⭐ 勇敢",
      "desc": "充滿正義感與勇氣，不管對手多強都絕不放手！",
      "intro": "交給我吧！我是{name}（{monster}），力量 {power}、體重 {weight}！不管對手多強我都不會退縮！"
    },
    "sleepy": {
      "name": "愛睡",
      "badge": "💤 愛睡",
      "desc": "隨時都在打瞌睡，但醒來認真拉繩時也很可靠喔。",
      "intro": "哈欠～我是{name}（{monster}），力量 {power}、體重 {weight}……開賽的時候記得叫醒我喔……"
    }
  }
};
