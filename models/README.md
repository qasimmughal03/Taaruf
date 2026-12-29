# On-device models

## Text interpretation

The application uses the quantized [all-MiniLM-L6-v2 ONNX conversion](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9) of [sentence-transformers/all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2). Apache License 2.0 applies. Files are unchanged except for renaming `onnx/model_quantized.onnx` to `minilm.onnx`. The matching tokenizer.json and tokenizer_config.json ship alongside it. The release gate checks all three SHA-256 digests. All inference uses the existing OCR worker and ONNX Runtime Web. No text is sent to the model host.

## PaddleOCR model assets

The two PP-OCRv6 Tiny ONNX archives are unmodified copies of the [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) assets referenced by @paddleocr/paddleocr-js 0.4.2. Distributed under the Apache License 2.0 in [LICENSE](LICENSE). The [detection model](https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_tiny_det_onnx_infer.tar) and [recognition model](https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_tiny_rec_onnx_infer.tar) use shorter filenames locally.

The SHA-256 digests record the bytes used in the comparison. The build serves only the two Tiny archives. PP-OCRv6 Small and PP-OCRv5 Mobile are comparison inputs only. All additional assets come from the local npm dependencies. Recheck the browser tests and worker runtime version whenever updating the SDK or models.
