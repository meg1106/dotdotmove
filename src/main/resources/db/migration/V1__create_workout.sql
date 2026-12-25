CREATE TABLE workout (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type             VARCHAR(20) NOT NULL
        CHECK (type IN ('RUN', 'BIKE', 'SWIM', 'STRENGTH', 'OTHER')),
    started_at       TIMESTAMPTZ NOT NULL,
    duration_seconds INTEGER     NOT NULL CHECK (duration_seconds > 0),
    distance_meters  INTEGER     CHECK (distance_meters > 0),
    avg_heart_rate   INTEGER     CHECK (avg_heart_rate > 0),
    -- 用開始時間防止重複匯入。不含 type，因為 type 之後可能手動改成游泳或健身
    CONSTRAINT uk_workout_started_at UNIQUE (started_at)
);

COMMENT ON TABLE workout IS '運動紀錄';
COMMENT ON COLUMN workout.id IS '編號';
COMMENT ON COLUMN workout.type IS '類型';
COMMENT ON COLUMN workout.started_at IS '開始時間';
COMMENT ON COLUMN workout.duration_seconds IS '時長（秒）';
COMMENT ON COLUMN workout.distance_meters IS '距離（公尺），沒有距離時空白';
COMMENT ON COLUMN workout.avg_heart_rate IS '平均心率，沒有心率時空白';
