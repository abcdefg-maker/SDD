"""
文件管理模块接口测试 - 正向测试
接口：
- GET /file/tree - 获取目录树
- GET /file/content - 获取文件内容
- POST /file/save - 保存文件
- POST /file/create - 创建文件/文件夹
- POST /file/delete - 删除文件/文件夹
- POST /file/rename - 重命名
- POST /file/move - 移动文件/文件夹
- POST /file/commit - 提交变动到 Git
"""
import pytest
import requests
import uuid


class TestFile:
    """文件管理接口正向测试"""

    @pytest.fixture
    def test_folder_name(self):
        """生成测试文件夹名"""
        return f"_test_{uuid.uuid4().hex[:8]}"

    @pytest.mark.file
    @pytest.mark.smoke
    def test_get_file_tree(self, base_url, no_auth_headers):
        """GET /file/tree - 获取目录树"""
        response = requests.get(
            f"{base_url}/file/tree",
            headers=no_auth_headers
        )

        assert response.status_code == 200
        data = response.json()
        assert "tree" in data
        assert isinstance(data["tree"], list)
        print(f"\n  根目录文件/文件夹数: {len(data['tree'])}")

    @pytest.mark.file
    def test_create_and_delete_folder(self, base_url, no_auth_headers, test_folder_name):
        """POST /file/create + /file/delete - 创建和删除文件夹"""
        # 创建文件夹
        create_resp = requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={
                "parent_path": "",
                "name": test_folder_name,
                "type": "folder"
            }
        )

        assert create_resp.status_code == 200
        data = create_resp.json()
        assert data.get("type") == "folder"
        print(f"\n  创建文件夹: {data.get('path')}")

        # 删除文件夹
        delete_resp = requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={
                "path": test_folder_name,
                "type": "folder"
            }
        )

        assert delete_resp.status_code == 200
        print(f"  删除文件夹: {test_folder_name}")

    @pytest.mark.file
    def test_create_save_read_delete_file(self, base_url, no_auth_headers, test_folder_name):
        """POST /file/create + /file/save + GET /file/content + POST /file/delete - 文件完整生命周期"""
        # 1. 创建文件夹
        requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={"parent_path": "", "name": test_folder_name, "type": "folder"}
        )

        # 2. 创建文件
        file_name = "test_file.txt"
        create_resp = requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={
                "parent_path": test_folder_name,
                "name": file_name,
                "type": "file"
            }
        )
        assert create_resp.status_code == 200
        file_path = f"{test_folder_name}/{file_name}"
        print(f"\n  创建文件: {file_path}")

        # 3. 保存内容
        test_content = "这是测试内容\nHello World!"
        save_resp = requests.post(
            f"{base_url}/file/save",
            headers=no_auth_headers,
            json={
                "path": file_path,
                "content": test_content
            }
        )
        assert save_resp.status_code == 200
        print(f"  保存内容: {len(test_content)} 字符")

        # 4. 读取内容
        read_resp = requests.get(
            f"{base_url}/file/content",
            headers=no_auth_headers,
            params={"path": file_path}
        )
        assert read_resp.status_code == 200
        data = read_resp.json()
        assert data.get("content") == test_content
        print(f"  读取验证: 内容一致")

        # 5. 清理：删除文件和文件夹
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": file_path, "type": "file"}
        )
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": test_folder_name, "type": "folder"}
        )
        print(f"  清理完成")

    @pytest.mark.file
    def test_rename_file(self, base_url, no_auth_headers, test_folder_name):
        """POST /file/rename - 重命名文件"""
        # 创建文件夹和文件
        requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={"parent_path": "", "name": test_folder_name, "type": "folder"}
        )
        old_name = "old_name.txt"
        new_name = "new_name.txt"
        requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={"parent_path": test_folder_name, "name": old_name, "type": "file"}
        )

        # 重命名
        rename_resp = requests.post(
            f"{base_url}/file/rename",
            headers=no_auth_headers,
            json={
                "path": f"{test_folder_name}/{old_name}",
                "new_name": new_name
            }
        )

        assert rename_resp.status_code == 200
        data = rename_resp.json()
        assert new_name in data.get("new_path", "")
        print(f"\n  重命名: {old_name} -> {new_name}")

        # 清理
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": f"{test_folder_name}/{new_name}", "type": "file"}
        )
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": test_folder_name, "type": "folder"}
        )

    @pytest.mark.file
    def test_move_file(self, base_url, no_auth_headers, test_folder_name):
        """POST /file/move - 移动文件"""
        # 创建源文件夹、目标文件夹和文件
        src_folder = f"{test_folder_name}_src"
        dst_folder = f"{test_folder_name}_dst"
        file_name = "move_test.txt"

        requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={"parent_path": "", "name": src_folder, "type": "folder"}
        )
        requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={"parent_path": "", "name": dst_folder, "type": "folder"}
        )
        requests.post(
            f"{base_url}/file/create",
            headers=no_auth_headers,
            json={"parent_path": src_folder, "name": file_name, "type": "file"}
        )

        # 移动文件
        move_resp = requests.post(
            f"{base_url}/file/move",
            headers=no_auth_headers,
            json={
                "source_path": f"{src_folder}/{file_name}",
                "target_folder": dst_folder
            }
        )

        assert move_resp.status_code == 200
        data = move_resp.json()
        print(f"\n  移动: {data.get('old_path')} -> {data.get('new_path')}")

        # 清理
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": f"{dst_folder}/{file_name}", "type": "file"}
        )
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": src_folder, "type": "folder"}
        )
        requests.post(
            f"{base_url}/file/delete",
            headers=no_auth_headers,
            json={"path": dst_folder, "type": "folder"}
        )

    @pytest.mark.file
    def test_git_commit(self, base_url, no_auth_headers):
        """POST /file/commit - Git 提交（无变动时测试）"""
        response = requests.post(
            f"{base_url}/file/commit",
            headers=no_auth_headers,
            json={"message": "Test commit from API test"}
        )

        assert response.status_code == 200
        data = response.json()
        assert "success" in data
        print(f"\n  Git 提交: has_changes={data.get('has_changes')}")
