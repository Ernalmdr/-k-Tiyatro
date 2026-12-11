class QuizOptionModel {
  final int id;
  final String optionText;
  final bool? isCorrect;

  QuizOptionModel({
    required this.id,
    required this.optionText,
    this.isCorrect,
  });

  factory QuizOptionModel.fromJson(Map<String, dynamic> json) {
    return QuizOptionModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      optionText: json['optionText'] ?? '',
      isCorrect: json['correct'],
    );
  }
}

class QuizQuestionModel {
  final int id;
  final String questionText;
  final String? explanation;
  final int points;
  final List<QuizOptionModel> options;

  QuizQuestionModel({
    required this.id,
    required this.questionText,
    this.explanation,
    required this.points,
    required this.options,
  });

  factory QuizQuestionModel.fromJson(Map<String, dynamic> json) {
    var rawOpts = (json['options'] as List?) ?? [];
    return QuizQuestionModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      questionText: json['questionText'] ?? '',
      explanation: json['explanation'],
      points: json['points'] ?? 10,
      options: rawOpts.map((o) => QuizOptionModel.fromJson(o)).toList(),
    );
  }
}

class QuizResultModel {
  final int attemptId;
  final int totalQuestions;
  final int correctCount;
  final int totalScore;

  QuizResultModel({
    required this.attemptId,
    required this.totalQuestions,
    required this.correctCount,
    required this.totalScore,
  });

  factory QuizResultModel.fromJson(Map<String, dynamic> json) {
    return QuizResultModel(
      attemptId: json['attemptId'] is int ? json['attemptId'] : int.parse(json['attemptId'].toString()),
      totalQuestions: json['totalQuestions'] ?? 0,
      correctCount: json['correctCount'] ?? 0,
      totalScore: json['totalScore'] ?? 0,
    );
  }
}
