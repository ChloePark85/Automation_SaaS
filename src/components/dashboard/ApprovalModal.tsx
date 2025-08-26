'use client';

import { useState } from 'react';
import { X, ThumbsUp, ThumbsDown, MessageSquare } from 'lucide-react';

interface ApprovalData {
  id: string;
  step: string;
  timestamp: string;
  data: {
    script?: string;
    audioFile?: string;
    thumbnailOptions?: string[];
    question: string;
  };
}

interface ApprovalModalProps {
  approval: ApprovalData | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove: (approved: boolean, feedback?: string, selectedOption?: string) => void;
}

export default function ApprovalModal({ 
  approval, 
  isOpen, 
  onClose, 
  onApprove 
}: ApprovalModalProps) {
  const [feedback, setFeedback] = useState('');
  const [selectedThumbnail, setSelectedThumbnail] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !approval) return null;

  const handleApprove = async (approved: boolean) => {
    setIsSubmitting(true);
    try {
      const approvalData: any = { 
        approved, 
        feedback: feedback.trim() || undefined 
      };
      
      if (approval.step === 'thumbnail_selection' && selectedThumbnail) {
        approvalData.selectedThumbnail = selectedThumbnail;
      }
      
      await onApprove(approved, feedback.trim() || undefined, selectedThumbnail || undefined);
      setFeedback('');
      setSelectedThumbnail('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (approval.step) {
      case 'script_review':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                생성된 스크립트:
              </label>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-800 whitespace-pre-wrap">
                  {approval.data.script}
                </p>
              </div>
            </div>
          </div>
        );

      case 'tts_review':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                생성된 음성 파일:
              </label>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">
                  {approval.data.audioFile}
                </p>
                {/* 실제 구현에서는 오디오 플레이어 추가 */}
                <div className="mt-2 text-xs text-gray-500">
                  오디오 플레이어는 추후 구현됩니다.
                </div>
              </div>
            </div>
          </div>
        );

      case 'thumbnail_selection':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                썸네일 옵션을 선택해주세요:
              </label>
              <div className="grid grid-cols-3 gap-3">
                {approval.data.thumbnailOptions?.map((thumbnail, index) => (
                  <div
                    key={thumbnail}
                    className={`relative cursor-pointer rounded-lg border-2 transition-colors ${
                      selectedThumbnail === thumbnail
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedThumbnail(thumbnail)}
                  >
                    <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                      <span className="text-xs text-gray-500">
                        썸네일 {index + 1}
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="text-xs text-gray-600 truncate">
                        {thumbnail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="text-sm text-gray-600">
            승인이 필요한 단계입니다.
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            승인 요청
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-4">
              {approval.data.question}
            </p>
          </div>

          {renderStepContent()}

          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              피드백 (선택사항):
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="수정 요청사항이나 피드백을 입력하세요..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-3 mt-6 pt-6 border-t">
            <button
              onClick={() => handleApprove(false)}
              disabled={isSubmitting}
              className="flex items-center px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ThumbsDown className="w-4 h-4 mr-2" />
              {isSubmitting ? '처리 중...' : '수정 요청'}
            </button>
            <button
              onClick={() => handleApprove(true)}
              disabled={isSubmitting}
              className="flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ThumbsUp className="w-4 h-4 mr-2" />
              {isSubmitting ? '처리 중...' : '승인'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}