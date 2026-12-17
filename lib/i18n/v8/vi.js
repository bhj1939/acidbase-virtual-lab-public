// v8: 발명연구소를 '배운 지시약의 산성·염기성 판단' 중심으로 (선생님 피드백 반영)
// - 사례 분석(지시약 분류) · 배운 지시약만 · 판단 방법 · 그림/카드는 심화(선택)
const dict = {
  "cvd_mode": "Hỗ trợ phân biệt màu",
  "cvd_hint": "Điều chỉnh màu thí nghiệm để học sinh mù màu đỏ-lục phân biệt dễ hơn. Hãy xem cả tên màu.",
  "cn": {
    "heading": "Chia sẻ bằng bản tin thẻ",
    "hint": "6 trang bản tin được tạo tự động từ phiếu tìm hiểu. Em chỉ cần tải lên một bức ảnh.",
    "need_card": "Chọn thẻ thiệt hại ở bước 1 để tạo bản tin.",
    "title": "Bản tin thiệt hại do axit hóa",
    "brand": "Phòng thí nghiệm axit-bazơ Gwanyangi",
    "cover_top": "Thiệt hại do axit hóa",
    "cover_bottom": "Bản tin thẻ",
    "investigated": "Sự axit hóa chúng em tìm hiểu",
    "no_photo": "Tải ảnh thiệt hại lên",
    "future": "Cỗ máy thời gian · Nếu axit hóa tiếp diễn",
    "empty": "Chưa viết. Hãy viết vào phiếu tìm hiểu.",
    "learned": "Điều em mới biết",
    "slide": "Trang bản tin {n}",
    "save_one": "Lưu trang này",
    "save_all": "Lưu cả 6 trang",
    "photo_title": "Ảnh thiệt hại",
    "photo_tip": "Một ảnh được dùng cho trang bìa và trang \"Mức độ thiệt hại\".",
    "photo_need": "Hãy lưu phiếu tìm hiểu trước khi tải ảnh lên.",
    "photo_up": "Tải ảnh lên",
    "photo_src": "PNG, JPG · Ghi nguồn của ảnh vào ô \"Nguồn\".",
    "board_tip": "Bản tin sẽ lên bảng chia sẻ để bạn bè lật xem.",
    "canva_more": "Trang trí thêm bằng Canva"
  },
  "env_desc": "Chọn một thẻ ví dụ thiệt hại do axit hóa và dùng thiết bị thông minh để tìm hiểu mức độ thiệt hại, nguyên nhân, kết quả nếu tiếp diễn và cách giải quyết.",
  "sol": {
    "antacid": "Nước hòa thuốc kháng axit"
  },
  "antacid": {
    "title": "💊 Thuốc kháng axit uống khi đau dạ dày thì sao?",
    "story": "Khi đau dạ dày, người ta có thể uống thuốc kháng axit. Vì sao uống thuốc này lại đỡ đau?",
    "q": "Nước hòa thuốc kháng axit có tính axit hay bazơ? Hãy dự đoán trước.",
    "guess": [
      "Em nghĩ là axit",
      "Em nghĩ là bazơ"
    ],
    "check": "Kiểm tra bằng chất chỉ thị",
    "pick_first": "Hãy chọn dự đoán trước.",
    "head": [
      "Chất chỉ thị",
      "Thay đổi màu"
    ],
    "rows": [
      [
        "Giấy quỳ xanh",
        "Không đổi"
      ],
      [
        "Giấy quỳ đỏ",
        "Chuyển xanh"
      ],
      [
        "Dung dịch phenolphtalein",
        "Chuyển đỏ"
      ]
    ],
    "result": "Nước hòa thuốc kháng axit có tính bazơ.",
    "right": "Em dự đoán đúng rồi!",
    "wrong": "Khác với dự đoán của em. Hãy nghĩ lại dựa vào sự thay đổi màu.",
    "why": "Dịch vị dạ dày có axit clohiđric mang tính axit. Khi thuốc kháng axit có tính bazơ hòa với dịch vị, tính axit yếu đi nên đỡ đau.",
    "safe": "Thuốc kháng axit là thuốc. Không tự ý nếm hay uống; chỉ uống đúng liều cùng người lớn."
  },
  "video_click": "Bấm vào hình để mở video trên YouTube",
  "env_warn": {
    "say": "Khoan! Đừng tin ngay những nguồn này",
    "items": [
      {
        "icon": "📝",
        "name": "Blog cá nhân",
        "why": "Khó biết ai viết và nội dung có đúng không."
      },
      {
        "icon": "📖",
        "name": "Từ điển ai cũng sửa được",
        "why": "Ai cũng sửa được nên có thể có thông tin sai."
      },
      {
        "icon": "🤖",
        "name": "Câu trả lời do AI tạo",
        "why": "Nghe có vẻ đúng nhưng có thể sai. Hãy kiểm tra bằng tài liệu khác."
      }
    ],
    "ok": {
      "icon": "🏛️",
      "name": "Tài liệu của cơ quan công, cơ quan chuyên môn",
      "why": "Hãy tìm tài liệu rõ nơi làm ra, như cơ quan nhà nước, viện nghiên cứu."
    }
  },
  "env_video_title": "Xem video trước",
  "env_video_name": {
    "rain": "Video mưa axit",
    "ocean": "Video axit hóa đại dương",
    "teacher": "Xem video"
  },
  "env_video_hint": "Video để xem trước khi tìm hiểu. Tài liệu để tìm hiểu thì em tự tìm kiếm bằng thiết bị thông minh.",
  "env_find_title": "Tự tìm tài liệu",
  "env_find_tips": [
    "Tìm kiếm bằng thiết bị thông minh và ghi mỗi tài liệu một dòng vào ô Nguồn (tên, nơi làm ra).",
    "Với mỗi tài liệu, kiểm tra nơi làm ra có phải cơ quan công hay chuyên môn không.",
    "Nếu bí, hãy hỏi Gwanyangi. Gwanyangi giúp em nghĩ cách tìm thay vì cho đáp án."
  ],
  "env_check_title": "Tài liệu có đáng tin không?",
  "env_check": {
    "org": "Nơi làm ra là cơ quan công hay cơ quan chuyên môn?",
    "on": "Tài liệu của cơ quan công, chuyên môn"
  },
  "env_check_n": "Đã kiểm tra {n}/{total}",
  "life_scene": {
    "tap_pour": "Bấm vào dụng cụ trong hình để đổ vào lỗ thoát nước",
    "tap_sprinkle": "Bấm vào dụng cụ trong hình để rắc lên đất",
    "hair_ok": "Có bọt, búi tóc tan ra và nước chảy xuống!",
    "hair_no": "Tóc không tan nên nước không chảy xuống.",
    "soil_ok": "Rắc bột vôi xong, mầm cây lại tươi tốt.",
    "soil_bad": "Rắc dung dịch có tính axit xong, mầm cây héo hơn.",
    "soil_water": "Chỉ tưới nước thì đất hầu như không thay đổi."
  },
  "env_pick": "Chọn thẻ ví dụ thiệt hại do axit hóa",
  "env_pick_hint": "Mỗi nhóm chọn 1 thẻ. (Thẻ ở trang 71 sách Quan sát thí nghiệm)",
  "env_cards": {
    "statue": "Tượng bị ăn mòn",
    "tree": "Cây chết khô",
    "rice": "Ruộng lúa chết khô",
    "mussel": "Sò chết",
    "fish": "Đàn cá chết",
    "coral": "San hô chết"
  },
  "env_sheet": "Tìm hiểu bằng thiết bị thông minh",
  "env_sheet_hint": "Tìm tài liệu của chuyên gia hoặc cơ quan nhà nước và tóm tắt bằng lời của em. Đừng chỉ tin một tài liệu, hãy tìm điểm chung trong nhiều tài liệu.",
  "env_field": {
    "known": "Điều em đã biết",
    "case": "Mức độ thiệt hại",
    "cause": "Nguyên nhân thiệt hại",
    "property": "Tính chất axit, bazơ liên quan",
    "impact": "Kết quả dự đoán nếu tiếp diễn",
    "solution": "Cách giải quyết",
    "learned": "Chia sẻ suy nghĩ · Điều em mới biết",
    "source": "Nguồn",
    "card": "Thẻ thiệt hại"
  },
  "env_field_hint": {
    "known": "Viết điều em đã biết về thẻ \"{card}\". Đây là suy nghĩ của em trước khi tìm hiểu.",
    "case": "Thiệt hại nghiêm trọng đến mức nào? Trông như thế nào?",
    "cause": "Vì sao có thiệt hại này? Cái gì đã bị axit hóa?",
    "property": "Viết tính chất của dung dịch axit, bazơ em đã thấy trong thí nghiệm ảo tiết 1 có liên quan đến thiệt hại này.",
    "impact": "Dự đoán điều gì sẽ xảy ra nếu axit hóa tiếp diễn. Viết xong em có thể kiểm tra bằng cỗ máy thời gian.",
    "solution": "Làm sao để giảm hoặc ngăn thiệt hại? Viết cả việc chúng ta có thể làm.",
    "learned": "Viết điều em mới biết khi tìm hiểu. Điều gì khác với suy nghĩ trước khi tìm hiểu?",
    "source": "Mỗi dòng một tài liệu. Luôn kiểm tra ai đã làm ra tài liệu đó."
  },
  "env_src_count": "{n} nguồn · cần ít nhất 2",
  "env_res_title": "Tài liệu thầy cô chọn",
  "env_res_tip": "Đây là tài liệu của cơ quan nhà nước. Thắc mắc gì hãy hỏi Gwanyangi. Gwanyangi chỉ trả lời trong tài liệu của thẻ này.",
  "env_before": "Suy nghĩ trước khi tìm hiểu",
  "tm": {
    "title": "Cỗ máy thời gian axit hóa",
    "stages": [
      "Lúc đầu",
      "Bây giờ",
      "Nếu axit hóa tiếp diễn"
    ],
    "btn": [
      "Lúc đầu",
      "Bây giờ",
      "Nếu tiếp diễn?"
    ],
    "slider": "Thanh thời gian",
    "go": "Khởi động cỗ máy thời gian",
    "say": [
      "Đây là hình ảnh lúc đầu. Hãy di chuyển cỗ máy thời gian và quan sát sự thay đổi nếu axit hóa tiếp diễn.",
      "Điều gì đã thay đổi? Hãy viết điều em quan sát vào \"Mức độ thiệt hại\".",
      "So sánh với dự đoán của em. Làm sao để ngăn thiệt hại này?"
    ],
    "lock": "Hãy viết \"Kết quả dự đoán nếu tiếp diễn\" trước để xem \"Nếu tiếp diễn?\".",
    "all_title": "Cỗ máy thời gian axit hóa",
    "pick": "Thẻ muốn xem",
    "mine": "Thẻ của em"
  },
  "inv": {
    "share_design_hint": "Em có thể đăng thẻ thiết kế lên bảng trước để nhận ý kiến của bạn. Khi thêm hình, thẻ sẽ thành “Phát minh hoàn chỉnh”.",
    "share_design_on": "Đăng thẻ thiết kế lên bảng",
    "stage_design": "📝 Thẻ thiết kế",
    "stage_done": "🎨 Phát minh hoàn chỉnh",
    "story_video": "Câu chuyện của Tiến sĩ Gwanyangi",
    "steps": [
      {
        "label": "Câu chuyện & ví dụ",
        "small": "Video · Phân loại chất chỉ thị"
      },
      {
        "label": "Vấn đề & ý tưởng",
        "small": "Bước 1 · Sổ nghiên cứu"
      },
      {
        "label": "Thiết kế",
        "small": "Bước 2 · Thẻ thiết kế"
      },
      {
        "label": "Vẽ tranh",
        "small": "Mở rộng (tùy chọn) · Canva"
      },
      {
        "label": "Thẻ phát minh",
        "small": "Mở rộng (tùy chọn) · Chia sẻ"
      }
    ],
    "mission": "Thiết kế phát minh dùng chất chỉ thị",
    "mission_sub": "Thiết kế phát minh giải quyết vấn đề trong cuộc sống bằng sự đổi màu axit, bazơ của các chất chỉ thị đã học.",
    "mission_ex": "Ví dụ) Kiểm tra sữa còn tươi: nếu chất chỉ thị bắp cải tím chuyển sang tông đỏ, ta kết luận sữa đã thành dung dịch axit và bị hỏng.",
    "story_title": "Câu chuyện · Phân tích ví dụ chất chỉ thị",
    "story_sub": "Xem video rồi chia các chất chỉ thị trong sách giáo khoa thành hai nhóm.",
    "case_title": "Phân loại các ví dụ chất chỉ thị",
    "case_sub": "Chạm vào một thẻ, rồi chạm vào hộp phù hợp.",
    "case_cards": "Thẻ chất chỉ thị cần phân loại",
    "case_bins": {
      "acidbase": "Chất chỉ thị cho biết axit hay bazơ",
      "substance": "Chất chỉ thị cho biết một chất cụ thể"
    },
    "cases": {
      "litmus": {
        "name": "Giấy quỳ",
        "desc": "Giấy quỳ xanh chuyển đỏ trong dung dịch axit, giấy quỳ đỏ chuyển xanh trong dung dịch bazơ."
      },
      "phenol": {
        "name": "Dung dịch phenolphtalein",
        "desc": "Chuyển đỏ trong dung dịch bazơ và không đổi màu trong dung dịch axit."
      },
      "cabbage": {
        "name": "Chất chỉ thị bắp cải tím",
        "desc": "Chuyển tông đỏ trong dung dịch axit, tông xanh hoặc vàng trong dung dịch bazơ."
      },
      "cat": {
        "name": "Chất chỉ thị kiểm tra chất thải của mèo",
        "desc": "Chuyển xanh lá nếu nước tiểu mèo có protein, chuyển xanh dương nếu có máu."
      },
      "urine": {
        "name": "Que thử nước tiểu",
        "desc": "Nhiều chất chỉ thị trên que đổi màu khi gặp glucose, protein, máu, v.v."
      },
      "forensic": {
        "name": "Chất chỉ thị trong pháp y",
        "desc": "Tìm xem có máu hay thuốc ở hiện trường vụ án không."
      }
    },
    "case_pick_card": "Trước tiên, chạm vào một thẻ chất chỉ thị.",
    "case_pick_bin": "Bây giờ chạm vào hộp mà chất chỉ thị này thuộc về.",
    "case_wrong": "Hãy nghĩ lại. Chất chỉ thị này đổi màu khi gặp gì?",
    "ex": {
      "title": "Phát minh làm từ chất chỉ thị",
      "sub": "Giống các chất chỉ thị đã học, những dụng cụ này dùng sự đổi màu để cho biết có tính axit hay bazơ. Chúng giúp bảo vệ môi trường quanh ta.",
      "photo_none": "Ảnh đang chuẩn bị",
      "how": "Cách tìm ra",
      "items": {
        "soil": {
          "name": "Bộ kiểm tra đất",
          "what": "Đất có bị axit hóa không",
          "how": "Ngâm đất trong nước, cho thuốc thử vào rồi so màu với bảng màu. Dùng để quyết định rắc bao nhiêu vôi lên đất bị axit hóa."
        },
        "water": {
          "name": "Bộ kiểm tra nước sông, ao",
          "what": "Nước có tính axit hay bazơ",
          "how": "Lấy một ít nước sông hoặc ao, nhúng giấy thử hoặc cho thuốc thử vào rồi so màu. Dùng để xem cá và sinh vật có sống tốt được không."
        },
        "rain": {
          "name": "Giấy thử, cảm biến mưa axit",
          "what": "Nước mưa có tính axit không",
          "how": "Hứng nước mưa, nhỏ lên giấy thử hoặc cảm biến đổi màu rồi so màu. Theo dõi thường xuyên giúp phòng tránh thiệt hại do mưa axit."
        }
      },
      "next": "Nhưng có phải chất chỉ thị nào cũng chỉ cho biết tính axit hay bazơ? Hãy xem câu chuyện của tiến sĩ Gwanyangi và phân loại các ví dụ."
    },
    "case_done": "Đã phân loại xong! Ba chất chỉ thị đã học cho biết dung dịch là axit hay bazơ, nhưng không cho biết các chất cụ thể như protein, máu hay glucose. Chúng ta sẽ thiết kế cách kết luận axit hay bazơ từ sự đổi màu của các chất chỉ thị đã học.",
    "case_need": "Hãy phân loại hết các thẻ để bắt đầu nghiên cứu.",
    "case_reset": "Làm lại",
    "f_find_help": "Viết xem đó là dung dịch axit hay bazơ, hoặc đã trở thành axit hay bazơ chưa.",
    "f_ind_help": "Chọn trong các chất chỉ thị đã học ở sách giáo khoa.",
    "ask_chat": "Muốn biết thêm ví dụ phát minh dùng chất chỉ thị? Hãy hỏi chatbot Gwanyangi!",
    "idea_words": [
      "Kiểm tra mưa axit ngày mưa",
      "Sữa có bị hỏng không",
      "Đất trong bồn hoa",
      "Cặn trong ấm nước",
      "Mùi tanh của cá",
      "Bậc đá ướt mưa",
      "Trồng rau",
      "Kiểm tra nước uống"
    ],
    "design_sub": "Thiết kế phát minh kết luận axit hay bazơ từ sự đổi màu của chất chỉ thị.",
    "d_name_ph": "Ví dụ) Cốc kiểm tra sữa tươi",
    "d_find": "Điều cần kiểm tra",
    "d_find_help": "Lấy từ sổ nghiên cứu.",
    "d_find_edit": "Sửa trong sổ nghiên cứu",
    "d_ind": "Chất chỉ thị sẽ dùng",
    "d_ind_help": "Chọn một chất chỉ thị đã học.",
    "ind_names": {
      "litmus": "Giấy quỳ",
      "phenol": "Dung dịch phenolphtalein",
      "cabbage": "Chất chỉ thị bắp cải tím"
    },
    "d_colors_help": "Chọn màu của chất chỉ thị khi gặp dung dịch axit và dung dịch bazơ.",
    "d_acid_row": "Trong dung dịch axit",
    "d_base_row": "Trong dung dịch bazơ",
    "d_need_ind": "Trước tiên, hãy chọn chất chỉ thị sẽ dùng.",
    "d_rule_bad": "Màu ở \"{row}\" khác với điều đã học trong sách. Kiểm tra trong phòng thí nghiệm ảo nhé?",
    "d_rule_ok": "Đúng với sự đổi màu đã học trong sách.",
    "d_judge": "Cách kết luận",
    "d_judge_help": "Chất chỉ thị chuyển sang màu nào thì em biết được điều gì?",
    "cm": {
      "title": "💬 Bình luận",
      "tip": "Hãy để lại lời hay về điểm tốt, điểm cần bổ sung và điều em mới biết.",
      "ph": "Viết bình luận (tối đa 100 ký tự)",
      "send": "Gửi",
      "sending": "Đang gửi…",
      "empty": "Chưa có bình luận. Em hãy viết đầu tiên nhé!",
      "owner": "Bạn làm thẻ",
      "me": "Em",
      "remove": "Xóa",
      "remove_ask": "Xóa bình luận này?",
      "count": "{n} bình luận",
      "label": "Nội dung bình luận"
    },
    "curious_title": "Kiểm tra đối tượng em đã thiết kế",
    "curious_sub": "Hãy dự đoán đối tượng em thiết kế có tính axit hay bazơ, rồi kiểm tra ở mục \"Dung dịch em tò mò là gì?\".",
    "d_judge_ph": "Ví dụ) Nếu chuyển tông đỏ, ta kết luận sữa đã thành dung dịch axit và bị hỏng.",
    "d_how_ph": [
      "Ví dụ) Rót một ít sữa vào cốc",
      "Ví dụ) Nhỏ vài giọt chất chỉ thị bắp cải tím",
      "Ví dụ) Nhìn màu và kết luận"
    ],
    "d_caution_ph": "Ví dụ) Không uống sữa đã thử, hãy đổ đi",
    "d_old_colors": "Sự đổi màu em đã viết trước đây",
    "adv_tag": "Mở rộng (tùy chọn)",
    "adv_title": "Viết chi tiết hơn về phát minh",
    "adv_sub": "Hãy viết hình dáng phát minh, ai dùng và dùng ở đâu, giúp ích gì. Không viết vẫn sang bước tiếp theo được.",
    "go_next_adv": "Đến hoạt động mở rộng",
    "skip_canva": "Xem thẻ phát minh khi chưa có tranh",
    "canva_sub": "Mở rộng (tùy chọn) · Vẽ tranh phát minh bằng Canva AI rồi tải lên."
  }
};

export default dict;
