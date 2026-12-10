# LeafLens — local Windows setup

Open the extracted folder containing `firebase.json` in VS Code. Use Node.js 22 or newer and 64-bit Python 3.12. The trained weights ship inside this project.

## 1. Connect your existing Firebase project

* Copy your working Firebase web configuration into `frontend/.env`. Alternatively copy `frontend/.env.example` and fill in the web app values from Firebase Project settings.
* In Firebase project `leaflens-7e99b`, enable the sign-in providers you use, authorize localhost for Google login, and create the default Firestore database.
* Put your private Firebase Admin service account JSON at `backend/serviceAccountKey.json`. Keep it private. It must belong to the same project as the frontend.
* If first configuring this project, review the included Firestore rules and indexes. From the project root deploy them using your Firebase CLI:
  ```powershell
  firebase login
  firebase deploy --only firestore --project leaflens-7e99b
  ```
  This updates the live database rules. The scan flow stores small previews in Firestore and requires no Firebase Storage bucket.

## 2. Start the model (terminal 1)

From the project root:
```powershell
cd backend/inference
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000
```
Open http://127.0.0.1:8000/health . Expect status ok and 27 classes. To try a leaf without Firebase, open http://127.0.0.1:8000/docs and use POST /predict → Try it out. If Windows Application Control blocks native PyTorch files, use an approved Python installation or run this terminal on a permitted machine. For a remote service configure MODEL_URL in the Node backend to its trusted private address.

## 3. Start the application backend (terminal 2)

Open a new terminal at the project root:
```powershell
cd backend
Copy-Item .env.example .env
npm install
npm start
```
Copy the env file only on first setup. http://127.0.0.1:8080/api/health checks the Node API. MODEL_URL defaults to http://127.0.0.1:8000. Python handles model inference, and Node verifies Firebase sign-in and manages scan records.

## 4. Start the frontend (terminal 3)

Open another terminal at the project root:
```powershell
cd frontend
npm ci
npm run dev
```
Open the localhost URL printed by Vite. Keep all three terminals open. On future starts run only the Uvicorn, npm start and npm run dev commands in their respective folders.

## Try a complete scan

Sign in, select a plant in My Garden, choose Scan this plant, upload one JPG, PNG or WebP up to 10 MB, and click Analyze leaf. The dashboard displays the result. Open History and refresh to verify the saved record. Previous scans remain accessible. If the model service is unavailable, the app keeps your selected image so you can retry.

## Model and interpretation

Weights: `backend/inference/models/resnet50_cpga_P8_seed43_best.pth`. Architecture: ResNet50 with Colour-Prior Guided Attention. The supplied predictor loads the checkpoint strictly and uses its own label order. P8 preprocessing applies orientation correction, RGB conversion, autocontrast, a median filter, 150×150 resizing and ImageNet normalization. The inference service uses the supplied default of 1024 pixels on the long side before P8 for large photos. Set MAX_INPUT_SIDE=0 for the training-resolution preprocessing path.

The model's top class and softmax score are stored with the scan. Below the supplied 0.5 threshold the result is Inconclusive. Plain crop-only labels such as “Tomato leaf” are interpreted as Healthy for reporting; named conditions are classified as Diseased. Confidence is a model score. Unsupported plants and non-leaf photos can still receive confident results. In particular, there is no healthy-potato output class. Garden plant selection links the record to that plant and does not constrain the model's labels.

For deployment, keep the inference service private behind the Node backend, protect Firebase credentials and use HTTPS. The default commands run a local project.
