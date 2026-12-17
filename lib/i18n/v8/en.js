// v8: 발명연구소를 '배운 지시약의 산성·염기성 판단' 중심으로 (선생님 피드백 반영)
// - 사례 분석(지시약 분류) · 배운 지시약만 · 판단 방법 · 그림/카드는 심화(선택)
const dict = {
  "cvd_mode": "Color assist",
  "cvd_hint": "Adjusts experiment colors so students with red-green color vision deficiency can tell them apart. Check the color names too.",
  "cn": {
    "heading": "Share as card news",
    "hint": "Six card news slides are made automatically from your research sheet. Just upload one photo.",
    "need_card": "Choose a damage card in step 1 to make card news.",
    "title": "Acidification Damage Card News",
    "brand": "Gwanyangi Acid-Base Lab",
    "cover_top": "Acidification Damage",
    "cover_bottom": "Card News",
    "investigated": "The acidification we researched",
    "no_photo": "Upload a damage photo",
    "future": "Time machine · As acidification goes further",
    "empty": "Not written yet. Write it in the research sheet.",
    "learned": "What I newly learned",
    "slide": "Card news slide {n}",
    "save_one": "Save this slide",
    "save_all": "Save all 6 slides",
    "photo_title": "Damage photo",
    "photo_tip": "One photo goes on the cover and the \"How bad the damage is\" slide.",
    "photo_need": "Save your research sheet first to upload a photo.",
    "photo_up": "Upload photo",
    "photo_src": "PNG, JPG · Write where the photo came from in \"Sources\".",
    "board_tip": "Your card news goes on the board so friends can flip through it.",
    "canva_more": "Decorate more with Canva"
  },
  "env_desc": "Choose one acidification damage card and use a smart device to research how bad the damage is, its cause, what will happen if it continues, and solutions.",
  "sol": {
    "antacid": "Antacid solution"
  },
  "antacid": {
    "title": "💊 What about antacids for a sore stomach?",
    "story": "People sometimes take an antacid when their stomach hurts. Why does an antacid make it hurt less?",
    "q": "Is antacid solution acidic or basic? Predict first.",
    "guess": [
      "I think acidic",
      "I think basic"
    ],
    "check": "Check with indicators",
    "pick_first": "Choose your prediction first.",
    "head": [
      "Indicator",
      "Color change"
    ],
    "rows": [
      [
        "Blue litmus paper",
        "No change"
      ],
      [
        "Red litmus paper",
        "Turns blue"
      ],
      [
        "Phenolphthalein solution",
        "Turns red"
      ]
    ],
    "result": "Antacid solution is basic.",
    "right": "Your prediction was right!",
    "wrong": "It was different from your prediction. Think again using the color changes as evidence.",
    "why": "Stomach juice contains hydrochloric acid, which is acidic. When a basic antacid mixes with it, the stomach juice becomes less acidic, so it hurts less.",
    "safe": "An antacid is a medicine. Never taste or take it on your own; take only the right amount with an adult."
  },
  "video_click": "Click the picture to open the video on YouTube",
  "env_warn": {
    "say": "Wait! Do not trust these sources as they are",
    "items": [
      {
        "icon": "📝",
        "name": "Personal blogs",
        "why": "It is hard to know who wrote it or whether it is right."
      },
      {
        "icon": "📖",
        "name": "Wikis anyone can edit",
        "why": "Anyone can change them, so wrong facts can slip in."
      },
      {
        "icon": "🤖",
        "name": "Answers made by AI",
        "why": "They can sound right but be wrong. Always check with other sources."
      }
    ],
    "ok": {
      "icon": "🏛️",
      "name": "Public and expert organizations",
      "why": "Look for sources where the maker is clear, like government agencies and research institutes."
    }
  },
  "env_video_title": "Watch the video first",
  "env_video_name": {
    "rain": "Acid rain video",
    "ocean": "Ocean acidification video",
    "teacher": "Watch the video"
  },
  "env_video_hint": "The video is for a first look before research. Find your research sources yourself by searching on a smart device.",
  "env_find_title": "Find sources yourself",
  "env_find_tips": [
    "Search on a smart device and write each source on its own line in the Source box (title, who made it).",
    "For each source, check whether it was made by a public or expert organization.",
    "If you get stuck, ask Gwanyangi. It helps you think about how to search instead of giving answers."
  ],
  "env_check_title": "Is the source trustworthy?",
  "env_check": {
    "org": "Was it made by a public or expert organization?",
    "on": "Public or expert source"
  },
  "env_check_n": "{n} of {total} checked",
  "life_scene": {
    "tap_pour": "Tap a tool in the picture to pour it into the drain",
    "tap_sprinkle": "Tap a tool in the picture to sprinkle it on the soil",
    "hair_ok": "Foam appears, the hair melts away and the water drains!",
    "hair_no": "The hair does not dissolve, so the water does not drain.",
    "soil_ok": "After sprinkling lime powder, the sprout is fresh and healthy again.",
    "soil_bad": "After the acidic liquid, the sprout wilted even more.",
    "soil_water": "Water alone barely changes the soil."
  },
  "env_pick": "Choose an acidification damage card",
  "env_pick_hint": "Each group chooses one card. (Workbook p. 71 cards)",
  "env_cards": {
    "statue": "Corroded statue",
    "tree": "Dead trees",
    "rice": "Rice field with dead rice",
    "mussel": "Dead shellfish",
    "fish": "Dead fish",
    "coral": "Dead coral"
  },
  "env_sheet": "Research with a smart device",
  "env_sheet_hint": "Find materials from experts or public institutions and sum them up in your own words. Do not trust just one source; look for the same facts in several.",
  "env_field": {
    "known": "What I already know",
    "case": "How bad the damage is",
    "cause": "Cause of the damage",
    "property": "Related acid and base properties",
    "impact": "What will happen if it continues",
    "solution": "Solutions",
    "learned": "Sharing ideas · What I newly learned",
    "source": "Sources",
    "card": "Damage card"
  },
  "env_field_hint": {
    "known": "Write what you already know about the \"{card}\" card. This is your idea before researching.",
    "case": "How serious is the damage? What does it look like?",
    "cause": "Why did this damage happen? What became acidic?",
    "property": "Which property of acidic or basic solutions from the Lesson 1 virtual lab is linked to this damage?",
    "impact": "Predict what will happen if acidification continues. After writing, you can check with the time machine.",
    "solution": "How can we reduce or prevent the damage? Include things we can do.",
    "learned": "Write what you newly learned. What changed from your idea before researching?",
    "source": "Write one source per line. Always check who made it."
  },
  "env_src_count": "{n} sources · at least 2 needed",
  "env_res_title": "Resources from your teacher",
  "env_res_tip": "These are public institution materials. Ask Gwanyangi about anything you wonder. Gwanyangi answers only from this card’s materials.",
  "env_before": "My idea before researching",
  "tm": {
    "title": "Acidification time machine",
    "stages": [
      "At first",
      "Now",
      "As acidification goes further"
    ],
    "btn": [
      "At first",
      "Now",
      "Further?"
    ],
    "slider": "Time bar",
    "go": "Start the time machine",
    "say": [
      "This is how it looked at first. Move the time machine and observe how it changes if acidification continues.",
      "What changed? Write what you observed in \"How bad the damage is\".",
      "Compare it with your prediction. How can we prevent this damage?"
    ],
    "lock": "Write \"What will happen if it continues\" first to see \"If it continues?\".",
    "all_title": "Acidification time machine",
    "pick": "Card to view",
    "mine": "My card"
  },
  "inv": {
    "share_design_hint": "Share your design card first to get feedback from classmates. When you add a picture, it becomes a \"Finished invention\".",
    "share_design_on": "Share design card on the board",
    "stage_design": "📝 Design card",
    "stage_done": "🎨 Finished invention",
    "story_video": "Dr. Gwanyangi's story",
    "steps": [
      {
        "label": "Story & cases",
        "small": "Video · Sort indicators"
      },
      {
        "label": "Problem & my idea",
        "small": "Step 1 · Research notebook"
      },
      {
        "label": "Design",
        "small": "Step 2 · Design card"
      },
      {
        "label": "Make a picture",
        "small": "Extension (optional) · Canva"
      },
      {
        "label": "Invention card",
        "small": "Extension (optional) · Share"
      }
    ],
    "mission": "Design an indicator invention",
    "mission_sub": "Design an invention that solves an everyday problem using the acidic and basic color changes of the indicators you learned.",
    "mission_ex": "e.g. Checking milk freshness: if red cabbage indicator turns a reddish color, we judge that the milk has become an acidic solution and has gone bad.",
    "story_title": "Story · Indicator case study",
    "story_sub": "Watch the video, then sort the indicators from the textbook into two groups.",
    "case_title": "Sort the indicator cases",
    "case_sub": "Tap a card, then tap the right box.",
    "case_cards": "Indicator cards to sort",
    "case_bins": {
      "acidbase": "Indicators that tell acidic or basic",
      "substance": "Indicators that tell a specific substance"
    },
    "cases": {
      "litmus": {
        "name": "Litmus paper",
        "desc": "Blue litmus paper turns red in acidic solutions, and red litmus paper turns blue in basic solutions."
      },
      "phenol": {
        "name": "Phenolphthalein solution",
        "desc": "Turns red in basic solutions and does not change color in acidic solutions."
      },
      "cabbage": {
        "name": "Red cabbage indicator",
        "desc": "Turns reddish in acidic solutions and bluish or yellowish in basic solutions."
      },
      "cat": {
        "name": "Cat litter test indicator",
        "desc": "Turns green if a cat’s urine has protein, and blue if it has blood."
      },
      "urine": {
        "name": "Urine test strip",
        "desc": "Several indicators on a stick change color when they meet glucose, protein, blood, and more."
      },
      "forensic": {
        "name": "Forensic indicator",
        "desc": "Finds out whether there is blood or drugs at a crime scene."
      }
    },
    "case_pick_card": "First, tap one indicator card.",
    "case_pick_bin": "Now tap the box this indicator belongs in.",
    "case_wrong": "Think again. What does this indicator meet to change color?",
    "ex": {
      "title": "Inventions made with indicators",
      "sub": "Like the indicators we learned, these tools use color changes to tell whether something is acidic or basic. They help protect our environment.",
      "photo_none": "Photo coming soon",
      "how": "How it works",
      "items": {
        "soil": {
          "name": "Soil test kit",
          "what": "Whether soil has become acidic",
          "how": "Soak soil in water, add the reagent, and compare the color with a color chart. It helps decide how much lime to spread on acidic soil."
        },
        "water": {
          "name": "River and pond water test kit",
          "what": "Whether water is acidic or basic",
          "how": "Take a little river or pond water, dip a test strip or add a reagent, and compare the colors. It helps check whether fish and other living things can live well."
        },
        "rain": {
          "name": "Acid rain test strip and sensor",
          "what": "Whether rainwater is acidic",
          "how": "Collect rainwater, put it on a color-changing strip or sensor, and compare the colors. Checking rain regularly helps prevent acid rain damage."
        }
      },
      "next": "But do all indicators tell us only acidic or basic? Watch Dr. Gwanyangi's story and sort the indicator examples."
    },
    "case_done": "All sorted! The three indicators we learned tell whether a solution is acidic or basic, but they cannot tell specific substances like protein, blood, or glucose. We will design ways to judge acidic or basic from the color changes of the indicators we learned.",
    "case_need": "Sort all the indicator cards to start your research.",
    "case_reset": "Try again",
    "f_find_help": "Write whether it is an acidic or basic solution, or whether it has become acidic or basic.",
    "f_ind_help": "Choose from the indicators you learned in the textbook.",
    "ask_chat": "Curious about other indicator inventions? Ask the Gwanyangi chatbot!",
    "idea_words": [
      "Checking acid rain on rainy days",
      "Has the milk gone bad?",
      "The soil in a flower bed",
      "Scale in a kettle",
      "Fishy smell",
      "Stone steps wet with rain",
      "Growing vegetables",
      "Checking drinking water"
    ],
    "design_sub": "Design an invention that judges acidic or basic from an indicator’s color change.",
    "d_name_ph": "e.g. Milk freshness cup",
    "d_find": "What to check",
    "d_find_help": "Taken from your research notebook.",
    "d_find_edit": "Edit in notebook",
    "d_ind": "Indicator to use",
    "d_ind_help": "Choose one of the indicators you learned.",
    "ind_names": {
      "litmus": "Litmus paper",
      "phenol": "Phenolphthalein solution",
      "cabbage": "Red cabbage indicator"
    },
    "d_colors_help": "Choose the color the indicator shows in an acidic solution and in a basic solution.",
    "d_acid_row": "In an acidic solution",
    "d_base_row": "In a basic solution",
    "d_need_ind": "First, choose the indicator to use.",
    "d_rule_bad": "The color for \"{row}\" is different from what you learned in the textbook. Shall we check in the virtual lab?",
    "d_rule_ok": "This matches the color changes from the textbook.",
    "d_judge": "How to judge",
    "d_judge_help": "What can you tell when the indicator turns each color?",
    "cm": {
      "title": "💬 Comments",
      "tip": "Leave kind words about what is good, what could be improved, and what you newly learned.",
      "ph": "Write a comment (up to 100 characters)",
      "send": "Post",
      "sending": "Posting…",
      "empty": "No comments yet. Be the first!",
      "owner": "Card maker",
      "me": "Me",
      "remove": "Delete",
      "remove_ask": "Delete this comment?",
      "count": "{n} comments",
      "label": "Comment"
    },
    "curious_title": "Check what you designed for",
    "curious_sub": "First predict whether your target is acidic or basic, then check it in \"What solution am I curious about?\".",
    "d_judge_ph": "e.g. If it turns reddish, we judge that the milk has become an acidic solution and has gone bad.",
    "d_how_ph": [
      "e.g. Pour a little milk into a cup",
      "e.g. Add a few drops of red cabbage indicator",
      "e.g. Look at the color and judge"
    ],
    "d_caution_ph": "e.g. Do not drink the tested milk; throw it away",
    "d_old_colors": "Color changes I wrote before",
    "adv_tag": "Extension (optional)",
    "adv_title": "Describe the invention in more detail",
    "adv_sub": "Write what your invention looks like, who uses it and where, and how it helps. You can go to the next step without these.",
    "go_next_adv": "Go to extension activities",
    "skip_canva": "See my invention card without a picture",
    "canva_sub": "Extension (optional) · Make a picture with Canva AI and upload it."
  }
};

export default dict;
