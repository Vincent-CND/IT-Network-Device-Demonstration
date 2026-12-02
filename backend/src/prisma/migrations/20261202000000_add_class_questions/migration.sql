CREATE TABLE "class_boxes" (
    "code" VARCHAR(10) PRIMARY KEY,
    "name" VARCHAR(80) NOT NULL,
    "teacherKey" CHAR(64) NOT NULL
);

CREATE TABLE "class_questions" (
    "id" SERIAL PRIMARY KEY,
    "boxCode" VARCHAR(10) NOT NULL REFERENCES "class_boxes"("code") ON DELETE CASCADE ON UPDATE CASCADE,
    "text" VARCHAR(500) NOT NULL,
    "answer" VARCHAR(2000)
);

CREATE INDEX "class_questions_boxCode_id_idx" ON "class_questions"("boxCode", "id");
