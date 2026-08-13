-- CreateTable
CREATE TABLE "Exam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "collegeName" TEXT NOT NULL,
    "collegeStatus" TEXT NOT NULL,
    "location" TEXT,
    "department" TEXT NOT NULL,
    "examType" TEXT NOT NULL,
    "examMonth" TEXT NOT NULL,
    "examYear" TEXT NOT NULL,
    "regulation" TEXT,
    "degree" TEXT NOT NULL,
    "programme" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "section" TEXT,
    "academicYear" TEXT,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "commonTo" TEXT,
    "duration" TEXT NOT NULL,
    "maxMarks" INTEGER NOT NULL,
    "paperCode" TEXT,
    "allowExtendedQuestions" BOOLEAN NOT NULL DEFAULT false,
    "btlEnabled" BOOLEAN NOT NULL DEFAULT false,
    "reuseSelectedQuestions" BOOLEAN NOT NULL DEFAULT false,
    "coDistributionMode" TEXT,
    "btlDistributionJson" TEXT,
    "difficultyDistributionJson" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Module" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "moduleNumber" INTEGER NOT NULL,
    "moduleName" TEXT NOT NULL,
    "description" TEXT,
    "topics" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "expectedQuestionCount" INTEGER,
    "targetMarks" INTEGER,
    "targetPercent" REAL,
    CONSTRAINT "Module_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CourseOutcome" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "targetMarks" INTEGER,
    "targetPercent" REAL,
    CONSTRAINT "CourseOutcome_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ModuleCO" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "coId" TEXT NOT NULL,
    "mappingType" TEXT NOT NULL,
    CONSTRAINT "ModuleCO_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ModuleCO_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ModuleCO_coId_fkey" FOREIGN KEY ("coId") REFERENCES "CourseOutcome" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MarkType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "marks" INTEGER NOT NULL,
    "numQuestions" INTEGER NOT NULL,
    "splitPattern" TEXT,
    "allowOr" BOOLEAN NOT NULL DEFAULT false,
    "orPatternType" TEXT,
    CONSTRAINT "MarkType_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PaperSection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "marksEach" INTEGER NOT NULL,
    "questionType" TEXT,
    "splitPattern" TEXT,
    "orEnabled" BOOLEAN NOT NULL DEFAULT false,
    "orPatternType" TEXT,
    CONSTRAINT "PaperSection_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BlueprintItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "sectionId" TEXT,
    "questionNumber" TEXT NOT NULL,
    "marks" INTEGER NOT NULL,
    "moduleId" TEXT,
    "coId" TEXT,
    "topic" TEXT,
    "btl" TEXT,
    "difficulty" TEXT,
    "orGroup" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BlueprintItem_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BlueprintItem_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "PaperSection" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "BlueprintItem_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "BlueprintItem_coId_fkey" FOREIGN KEY ("coId") REFERENCES "CourseOutcome" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "blueprintItemId" TEXT,
    "number" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "marks" INTEGER NOT NULL,
    "moduleId" TEXT,
    "topic" TEXT,
    "coId" TEXT,
    "btl" TEXT,
    "difficulty" TEXT,
    "questionType" TEXT,
    "coReason" TEXT,
    "btlReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Question_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Question_blueprintItemId_fkey" FOREIGN KEY ("blueprintItemId") REFERENCES "BlueprintItem" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Question_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Question_coId_fkey" FOREIGN KEY ("coId") REFERENCES "CourseOutcome" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReferencePaper" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "extractedText" TEXT,
    "layoutJson" TEXT,
    "detectedStructure" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReferencePaper_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Template" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT,
    "name" TEXT NOT NULL,
    "layoutJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Template_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ModuleCO_moduleId_coId_key" ON "ModuleCO"("moduleId", "coId");

-- CreateIndex
CREATE UNIQUE INDEX "Question_blueprintItemId_key" ON "Question"("blueprintItemId");
