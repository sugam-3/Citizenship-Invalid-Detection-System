import os
import numpy as np
import tensorflow as tf
from django.conf import settings


class CitizenshipChecker:
    _model = None  # Class-level cache for the model

    def __init__(self):
        self.model_path = os.path.join(
            settings.BASE_DIR, 'ai_engine', 'models', 'project1finalcitizenship_model.h5'
        )
        if CitizenshipChecker._model is None:
            if os.path.exists(self.model_path):
                try:
                    CitizenshipChecker._model = tf.keras.models.load_model(self.model_path)
                    print(f"Citizenship model loaded from: {self.model_path}")
                except Exception as e:
                    print(f" Error loading citizenship model: {str(e)}")
            else:
                print(f"Model not found at: {self.model_path}")

    @property
    def model(self):
        return CitizenshipChecker._model

    def preprocess_image(self, image_path):
        """
        Reads and preprocesses image for the model:
          - Convert BGR → RGB
          - Resize to 224x224
          - Normalize pixels to [0, 1]
          - Add batch dimension → shape (1, 224, 224, 3)
        """
        import cv2
        image = cv2.imread(image_path)
        if image is None:
            raise ValueError(f"Image not found or unreadable: {image_path}")

        # OpenCV reads in BGR; convert to RGB
        image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

        # Resize to match model input
        image = cv2.resize(image, (224, 224))

        # Normalize to [0, 1]
        image = image.astype('float32') / 255.0

        # Add batch dimension
        image = np.expand_dims(image, axis=0)

        return image

    def verify_citizenship(self, image_path):
        """
        Runs model inference on the uploaded image.

        Threshold rule (as specified by user):
          - confidence_score > 0.5  → GENUINE
          - confidence_score <= 0.5 → FRAUDULENT

        Returns a dict with keys:
          is_valid, is_fraud, confidence, message
        """
        if self.model is None:
            # Model not available – allow upload but log warning
            print("ML Model not loaded. Skipping verification.")
            return {
                'is_valid': True,
                'is_fraud': False,
                'confidence': None,
                'message': 'ML model not available. Verification skipped.'
            }

        try:
            image = self.preprocess_image(image_path)

            # Raw prediction from the model
            prediction = self.model.predict(image, verbose=0)
            print(f"Raw prediction: {prediction}")

            # ── Single-output sigmoid (shape: (1, 1)) ──────────────────────────
            if prediction.shape[-1] == 1:
                confidence = float(prediction[0][0])
                is_valid = confidence > 0.5          # user-specified rule

            # ── Multi-output softmax (shape: (1, N)) ──────────────────────────
            else:
                # confidence is the probability of the highest-scoring class
                confidence = float(np.max(prediction[0]))
                class_idx = int(np.argmax(prediction[0]))
                print(f"argmax class: {class_idx}, confidence: {confidence:.4f}")

                # We use the raw max-confidence as the "genuine confidence"
                # Then apply the same > 0.5 threshold
                # (If your labels are 0=genuine/1=fake, flip is_valid below)
                genuine_confidence = float(prediction[0][0])   # probability of class 0
                confidence = genuine_confidence
                is_valid = genuine_confidence > 0.5

            is_fraud = not is_valid

            if is_valid:
                message = f"Citizenship document is GENUINE (Confidence: {confidence:.2f})"
            else:
                message = f"Document detected as INVALID (Confidence: {confidence:.2f})"

            print(f"is_valid={is_valid}, confidence={confidence:.4f}")

            return {
                'is_valid': is_valid,
                'is_fraud': is_fraud,
                'confidence': confidence,
                'message': message
            }

        except Exception as e:
            print(f"Error during model inference: {str(e)}")
            return {
                'is_valid': False,
                'is_fraud': True,
                'confidence': None,
                'message': f'Error processing image: {str(e)}'
            }
