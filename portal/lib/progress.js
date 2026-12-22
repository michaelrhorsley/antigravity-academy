'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_PROGRESS_PATH = path.join(__dirname, '..', '..', '.portal-progress.json');

function createEmptyProgress() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    completedSteps: {},
    quizResults: {},
    verifications: {},
  };
}

function readProgress(progressPath = DEFAULT_PROGRESS_PATH) {
  if (!fs.existsSync(progressPath)) {
    return createEmptyProgress();
  }
  try {
    const raw = fs.readFileSync(progressPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyProgress(),
      ...parsed,
      completedSteps: parsed.completedSteps || {},
      quizResults: parsed.quizResults || {},
      verifications: parsed.verifications || {},
    };
  } catch {
    return createEmptyProgress();
  }
}

function writeProgress(data, progressPath = DEFAULT_PROGRESS_PATH) {
  const payload = {
    ...data,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  const tmpPath = `${progressPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, progressPath);
  return payload;
}

function setStepCompleted(stepId, completed, progressPath = DEFAULT_PROGRESS_PATH) {
  const progress = readProgress(progressPath);
  if (completed) {
    progress.completedSteps[stepId] = true;
  } else {
    delete progress.completedSteps[stepId];
  }
  return writeProgress(progress, progressPath);
}

function saveQuizResult(moduleId, result, progressPath = DEFAULT_PROGRESS_PATH) {
  const progress = readProgress(progressPath);
  progress.quizResults[moduleId] = {
    ...result,
    submittedAt: new Date().toISOString(),
  };
  return writeProgress(progress, progressPath);
}

function saveVerificationResult(moduleId, result, progressPath = DEFAULT_PROGRESS_PATH) {
  const progress = readProgress(progressPath);
  progress.verifications[moduleId] = {
    ...result,
    checkedAt: new Date().toISOString(),
  };
  return writeProgress(progress, progressPath);
}

function resetProgress(progressPath = DEFAULT_PROGRESS_PATH) {
  return writeProgress(createEmptyProgress(), progressPath);
}

module.exports = {
  DEFAULT_PROGRESS_PATH,
  createEmptyProgress,
  readProgress,
  writeProgress,
  setStepCompleted,
  saveQuizResult,
  saveVerificationResult,
  resetProgress,
};
